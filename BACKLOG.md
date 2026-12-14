# Improvement Backlog

Code review follow-ups, ordered roughly by priority. Items marked ✅ are done.

## Security

- ✅ `manage-approvals` edge function now requires an authenticated, approved caller.
  - **Deploy required:** `supabase functions deploy manage-approvals`
  - **Remaining risk:** any *approved* user can still approve/reject others. If you
    need tighter control, add an `is_admin`/`role` column to `user_approvals` (or a
    separate `admin_users` table) and check it in the function.
- ⚠️ `workout_completions` RLS policies allow public insert/update/delete
  ("Anyone can ..." from migration `20260203194457`, never dropped). Deliberately
  left as-is because parents mark workouts from public `/player/:id` links.
  Revisit if parents get accounts: restrict writes to authenticated users and add
  a parent↔pitcher relationship.
- ⚠️ `anthropic-proxy` edge function is an open proxy (`Access-Control-Allow-Origin: *`,
  no caller verification). Low risk since callers supply their own API key, but
  consider `verify_jwt = true` in `supabase/config.toml` or an auth check.
- ⚠️ `.env` is committed to git and is dead config — `client.ts` hardcodes the
  Supabase URL/anon key, and the same key is hardcoded in `src/lib/scan-form.ts`.
  Pick one source of truth (`import.meta.env.VITE_SUPABASE_*`), delete `.env` from
  git tracking, and add `.env` to `.gitignore`. The anon key is public by design;
  the issue is drift between three copies.

## Bugs / correctness

- ✅ `checkApproval` in `use-auth.ts` no longer signs users out on transient
  query errors (returns `null` = unknown; only definitive "not approved" signs out).
- ✅ `outings.pitcher_id` now stores the real `pitchers.id` UUID instead of a
  name slug. `Outing.pitcherId` added; writes flow through `OutingForm`,
  `PitcherDetail` (live charting), and `PaperFormScanner`; reads match by ID with
  name fallback. **Migration `20261214120000_backfill-outing-pitcher-ids.sql`
  backfills legacy slug rows — must be applied** (`supabase db push` or via dashboard).
- `updateOuting` doesn't persist `videoUrl2`, `video1PitchType`, `video1Velocity`,
  `video2PitchType`, `video2Velocity` — fields collected by edit flows are dropped.
  `addOuting` also never inserts them. Audit `EditOutingDialog` and wire all fields.
- `toggleCompletion` in `use-workouts.ts` can race/double-insert on rapid taps.
  Add a unique constraint on `(assignment_id, week_start, day_of_week)` and use
  upsert, or disable the cell while pending. Also `isLoading` never resolves when
  `pitcherId` is undefined.
- `compressImage` comment says 1024px but `MAX = 1920`; the >5MB retry only tries
  quality 0.65 once and can still exceed the limit. Fix comment, iterate quality
  down to a floor, and enforce a hard size cap.
- `PlayerDashboard` reads `window.location.search` instead of `useSearchParams` —
  won't react to client-side navigation. Same for any other `location.search` uses.
- `withTimeout` is redefined every render inside `PlayerDashboard` — hoist to `lib/`.
- Regenerate `src/integrations/supabase/types.ts` (`supabase gen types typescript`)
  — it's stale (`photo_url`, `dashboard_settings`, `teams.design_system` etc. are
  missing, forcing ~42 `as any` casts).

## Code quality / structure

- Extract the duplicated row→domain mappers in `use-outings.ts` (fetch + insert
  map the same ~20 fields twice) and similar patterns in `use-workouts.ts` /
  the three dashboard pages into shared `mapOutingRow()` helpers.
- Delete `initialPitchers` in `src/lib/pitcher-data.ts` — dead code containing
  real athletes' names (youth PII in the repo, against CLAUDE.md guidance).
- Mount only one toast system — `App.tsx` renders both `Toaster` and `Sonner`.
- `CombinedDashboard` / `AllTimeStats` still group outings by `pitcherName`;
  switch to `pitcherId` now that it's populated (name is display-only).
- `Index.handleAddOuting` finds the pitcher by name to save pitch locations —
  use `outingData.pitcherId` directly.
- ~59 eslint errors, mostly `@typescript-eslint/no-explicit-any`. Biggest clusters:
  `PlayerDashboard.tsx` (`as any` on team/settings rows — fixed by regenerating
  types), `use-auth.ts`, `use-outings.ts`, `use-pitchers.ts` (`error: any` catches).
- `PitcherDetail.tsx` (825 lines) and other large components would benefit from
  splitting — e.g. stats calculation, video section, badge display into hooks/
  subcomponents.

## Repo hygiene

- `CLAUDE.md` describes an "Arm Care Tracker MVP" — this is a baseball pitching
  dashboard. Rewrite so AI tooling gets accurate context.
- `bun.lockb` (deprecated binary lockfile) committed alongside `bun.lock` — remove it.
- `design-md/` (~56 design reference folders) and `design-md.zip` (1MB) committed —
  consider gitignoring or moving to a separate repo.
- `.DS_Store` files committed despite being in `.gitignore` — `git rm --cached`.

## Testing

- Only `src/test/example.test.ts` exists. High-value targets (pure functions):
  `calculatePitcherStats`, `calculateRestStatus`/`getDaysRestNeeded`,
  `evaluateBadges`, `validateOuting`, slug/backfill logic.
- No tests cover the auth approval flow or the outing↔pitcher matching —
  add tests for the `pitcherId`-vs-name fallback in `calculatePitcherStats`.
