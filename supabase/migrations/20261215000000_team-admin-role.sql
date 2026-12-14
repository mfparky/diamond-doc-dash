-- Add a delegated "admin" team role.
--
-- Semantics: owner > admin > member > scorekeeper.
--   owner     — everything, including granting/revoking admin and the join code
--   admin     — full team management (same data powers as owner: deletes,
--               branding, member management of member/scorekeeper rows) but
--               can never touch owner rows or grant the admin role
--   member    — coach access (unchanged)
--   scorekeeper — live pitch counter only (unchanged)
--
-- Platform admin (approvals, rankings) remains a separate email allow-list —
-- team admins get NO platform powers.

BEGIN;

-- 1. Allow 'admin' in the role CHECK constraint.
ALTER TABLE public.team_members DROP CONSTRAINT IF EXISTS team_members_role_check;
ALTER TABLE public.team_members
  ADD CONSTRAINT team_members_role_check
  CHECK (role IN ('owner', 'admin', 'member', 'scorekeeper'));

-- 2. is_team_admin: owner OR admin. Used everywhere "manage the team" is
--    required; is_team_owner stays strict-owner for ownership actions.
CREATE OR REPLACE FUNCTION public.is_team_admin(_user_id uuid, _team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _user_id IS NOT NULL AND _team_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.team_members
    WHERE user_id = _user_id AND team_id = _team_id AND role IN ('owner', 'admin')
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_team_admin(uuid, uuid) TO authenticated;

-- 3. Owner-gated team surfaces become admin-inclusive.

-- outings
DROP POLICY IF EXISTS "Team owners can delete outings" ON public.outings;
CREATE POLICY "Team admins can delete outings"
  ON public.outings FOR DELETE
  USING (
    is_team_admin(auth.uid(), team_id)
    OR (team_id IS NULL AND user_id = auth.uid())
  );

-- workout_assignments
DROP POLICY IF EXISTS "Team owners can delete workout_assignments" ON public.workout_assignments;
CREATE POLICY "Team admins can delete workout_assignments"
ON public.workout_assignments FOR DELETE
USING (is_team_admin(auth.uid(), team_id) OR (team_id IS NULL AND user_id = auth.uid()));

-- games
DROP POLICY IF EXISTS "Team owners can delete games" ON public.games;
CREATE POLICY "Team admins can delete games" ON public.games FOR DELETE
  USING (is_team_admin(auth.uid(), team_id) OR ((team_id IS NULL) AND (user_id = auth.uid())));

-- game_pitches
DROP POLICY IF EXISTS "Team owners can delete game_pitches" ON public.game_pitches;
CREATE POLICY "Team admins can delete game_pitches" ON public.game_pitches FOR DELETE
  USING (is_team_admin(auth.uid(), team_id) OR ((team_id IS NULL) AND (user_id = auth.uid())));

-- team logo storage policies
DROP POLICY IF EXISTS "Team owners can upload their team logo" ON storage.objects;
CREATE POLICY "Team admins can upload their team logo"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'team-logos'
  AND public.is_team_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS "Team owners can update their team logo" ON storage.objects;
CREATE POLICY "Team admins can update their team logo"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'team-logos'
  AND public.is_team_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS "Team owners can delete their team logo" ON storage.objects;
CREATE POLICY "Team admins can delete their team logo"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'team-logos'
  AND public.is_team_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);

-- join code: admins managing the team need it too
CREATE OR REPLACE FUNCTION public.get_own_team_join_code(p_team_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT t.join_code
  FROM public.teams t
  WHERE t.id = p_team_id
    AND public.is_team_admin(auth.uid(), p_team_id);
$$;

GRANT EXECUTE ON FUNCTION public.get_own_team_join_code(uuid) TO authenticated;

-- 4. remove_team_member: owner removes admin/member/scorekeeper;
--    admin removes member/scorekeeper only. Owner rows are untouchable.
CREATE OR REPLACE FUNCTION public.remove_team_member(p_member_row_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_team_id uuid;
  v_target_role text;
  v_caller_is_owner boolean;
  v_caller_is_admin boolean;
BEGIN
  SELECT team_id, role INTO v_team_id, v_target_role
  FROM public.team_members WHERE id = p_member_row_id;
  IF v_team_id IS NULL THEN
    RAISE EXCEPTION 'Membership not found';
  END IF;
  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'Team owners cannot be removed';
  END IF;

  v_caller_is_owner := public.is_team_owner(auth.uid(), v_team_id);
  v_caller_is_admin := public.is_team_admin(auth.uid(), v_team_id);

  IF NOT (
    v_caller_is_owner
    OR (v_caller_is_admin AND v_target_role IN ('member', 'scorekeeper'))
  ) THEN
    RAISE EXCEPTION 'Only the team owner or an admin can remove members';
  END IF;

  DELETE FROM public.team_members WHERE id = p_member_row_id AND role <> 'owner';
END;
$$;

GRANT EXECUTE ON FUNCTION public.remove_team_member(uuid) TO authenticated;

-- 5. set_team_member_role: change a member's role.
--    - 'owner' can never be set or modified through this function
--    - 'admin' can only be granted/revoked by an owner
--    - admins can only change member/scorekeeper targets
CREATE OR REPLACE FUNCTION public.set_team_member_role(p_member_row_id uuid, p_new_role text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_team_id uuid;
  v_target_role text;
  v_caller_is_owner boolean;
  v_caller_is_admin boolean;
BEGIN
  IF p_new_role NOT IN ('admin', 'member', 'scorekeeper') THEN
    RAISE EXCEPTION 'Invalid role: %', p_new_role;
  END IF;

  SELECT team_id, role INTO v_team_id, v_target_role
  FROM public.team_members WHERE id = p_member_row_id;
  IF v_team_id IS NULL THEN
    RAISE EXCEPTION 'Membership not found';
  END IF;
  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'Team owners cannot be modified';
  END IF;

  v_caller_is_owner := public.is_team_owner(auth.uid(), v_team_id);
  v_caller_is_admin := public.is_team_admin(auth.uid(), v_team_id);
  IF NOT v_caller_is_admin THEN
    RAISE EXCEPTION 'Only the team owner or an admin can change roles';
  END IF;

  -- Granting or revoking admin is owner-only.
  IF (p_new_role = 'admin' OR v_target_role = 'admin') AND NOT v_caller_is_owner THEN
    RAISE EXCEPTION 'Only the team owner can grant or revoke admin';
  END IF;

  -- Non-owner admins can only touch plain members and scorekeepers.
  IF NOT v_caller_is_owner AND v_target_role NOT IN ('member', 'scorekeeper') THEN
    RAISE EXCEPTION 'Admins can only change member and scorekeeper roles';
  END IF;

  UPDATE public.team_members SET role = p_new_role WHERE id = p_member_row_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_team_member_role(uuid, text) TO authenticated;

-- 6. add_team_member: the supported way for admins/owners to add a member by
--    email. Looks up the approved signup in user_approvals, enforces role
--    rules, and inserts — replacing direct table writes that depend on
--    drifted RLS policies.
CREATE OR REPLACE FUNCTION public.add_team_member(p_team_id uuid, p_email text, p_role text DEFAULT 'scorekeeper')
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_caller_is_owner boolean;
  v_new_member_id uuid;
BEGIN
  IF p_role NOT IN ('admin', 'member', 'scorekeeper') THEN
    RAISE EXCEPTION 'Invalid role: %', p_role;
  END IF;
  IF NOT public.is_team_admin(auth.uid(), p_team_id) THEN
    RAISE EXCEPTION 'Only the team owner or an admin can add members';
  END IF;
  IF p_role = 'admin' AND NOT public.is_team_owner(auth.uid(), p_team_id) THEN
    RAISE EXCEPTION 'Only the team owner can grant admin';
  END IF;

  SELECT user_id INTO v_user_id
  FROM public.user_approvals
  WHERE lower(email) = lower(trim(p_email)) AND status = 'approved'
  LIMIT 1;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No approved user found for that email';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.team_members
    WHERE team_id = p_team_id AND user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'That user is already a member of this team';
  END IF;

  INSERT INTO public.team_members (team_id, user_id, role)
  VALUES (p_team_id, v_user_id, p_role)
  RETURNING id INTO v_new_member_id;

  RETURN v_new_member_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_team_member(uuid, text, text) TO authenticated;

COMMIT;
