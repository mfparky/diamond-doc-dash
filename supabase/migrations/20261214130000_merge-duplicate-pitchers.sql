-- Merge duplicate pitchers rows into the current (2026-10-30) roster.
-- The Jan-21 roster was re-created on Oct-30 (new season), leaving two rows per
-- name. The Oct-30 UUIDs hold nearly all outings/pitch_locations/workouts, so
-- they are canonical. Stray rows on the old UUIDs (and the legacy
-- 'jackson-dabusinskas' slug in outings/pitch_locations) are repointed first.

BEGIN;

-- loser_id (stale) -> winner_id (current roster)
CREATE TEMP TABLE pitcher_merge ON COMMIT DROP AS
SELECT * FROM (VALUES
  ('bc73b959-ffb5-402e-81e4-f1bfe26badf2'::uuid, '6b49abad-3024-4640-bbf2-fa973b8f4fe2'::uuid), -- Ari Van Pelt
  ('04e17f95-3f74-4b43-86ca-ac439f971035'::uuid, '69330615-d3ec-402a-a842-6a672f23c208'::uuid), -- Colin Perry
  ('d81ee310-4daf-4612-b166-426cb95abbe0'::uuid, '8518e580-f519-458b-9854-73dcf45585f6'::uuid), -- Eli Aitchison
  ('4e90d832-7a3a-4d42-af99-18fbc4e4d2a5'::uuid, 'ad6d037b-73dd-4cc4-a257-0228fee17770'::uuid), -- Jackson Dabuzinskas
  ('9ddc52ce-7d87-44ab-9e3c-8e50b5d1cc2c'::uuid, '0892235d-96fc-41a2-bb9f-52162c9391f9'::uuid), -- Mason Gomes
  ('a333a663-2383-4b5b-bdb4-8243338f3675'::uuid, 'ab6b9151-a667-439d-8b9a-ae8a210bc81c'::uuid), -- Nico Aitchison
  ('babc4c36-fb70-48bc-8904-b050b5d6dcfa'::uuid, '67400876-a301-4828-b9fc-a5ca8ef52ebb'::uuid), -- Nicolas Srenk
  ('37abd7ad-1bc4-4dec-af83-8d4a703f632c'::uuid, 'f338b8dd-5ae3-4be6-b5e1-9fbdaabcac67'::uuid), -- Owen Parkinson
  ('b51454be-c6c0-428c-b677-57723642aab9'::uuid, '94d5a290-78ef-4d00-91d2-f885b0a907ba'::uuid), -- Sebastien Poulin
  ('7ec2b74d-752b-4133-9b3e-ff1ecf630c71'::uuid, 'a2161cc7-1b87-4883-9803-62b59df922b6'::uuid)  -- Will Smith
) AS t(loser_id, winner_id);

-- TEXT-keyed tables: repoint loser UUIDs and the legacy name slug
UPDATE public.outings o
SET pitcher_id = m.winner_id::text
FROM pitcher_merge m
WHERE o.pitcher_id = m.loser_id::text;

UPDATE public.outings
SET pitcher_id = 'ad6d037b-73dd-4cc4-a257-0228fee17770'
WHERE pitcher_id = 'jackson-dabusinskas';

UPDATE public.pitch_locations pl
SET pitcher_id = m.winner_id::text
FROM pitcher_merge m
WHERE pl.pitcher_id = m.loser_id::text;

UPDATE public.pitch_locations
SET pitcher_id = 'ad6d037b-73dd-4cc4-a257-0228fee17770'
WHERE pitcher_id = 'jackson-dabusinskas';

-- outings.pitcher_uuid is a UUID FK column added outside migrations; repoint it too
UPDATE public.outings o
SET pitcher_uuid = m.winner_id
FROM pitcher_merge m
WHERE o.pitcher_uuid = m.loser_id;

-- UUID-keyed tables with FK to pitchers(id): repoint before deleting losers
UPDATE public.workout_assignments wa
SET pitcher_id = m.winner_id
FROM pitcher_merge m
WHERE wa.pitcher_id = m.loser_id;

-- Drop loser-side completions that would collide with an existing canonical row
-- (same assignment + week + day) so the repoint below can't violate uniqueness
DELETE FROM public.workout_completions c
USING pitcher_merge m
WHERE c.pitcher_id = m.loser_id
  AND EXISTS (
    SELECT 1 FROM public.workout_completions c2
    WHERE c2.pitcher_id = m.winner_id
      AND c2.assignment_id = c.assignment_id
      AND c2.week_start = c.week_start
      AND c2.day_of_week = c.day_of_week
  );

UPDATE public.workout_completions wc
SET pitcher_id = m.winner_id
FROM pitcher_merge m
WHERE wc.pitcher_id = m.loser_id;

-- Drift-created tables with FK to pitchers(id): repoint before deleting losers
UPDATE public.pitcher_stat_snapshots ps
SET pitcher_id = m.winner_id
FROM pitcher_merge m
WHERE ps.pitcher_id = m.loser_id;

UPDATE public.report_cards rc
SET pitcher_id = m.winner_id
FROM pitcher_merge m
WHERE rc.pitcher_id = m.loser_id;

-- Delete the stale pitcher rows (FK CASCADE is safe: child rows were repointed)
DELETE FROM public.pitchers p
USING pitcher_merge m
WHERE p.id = m.loser_id;

-- Restore name uniqueness now that duplicates are gone
CREATE UNIQUE INDEX IF NOT EXISTS pitchers_name_key ON public.pitchers (name);

COMMIT;
