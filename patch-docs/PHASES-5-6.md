# Phases 5-6: scout accounts, scoped assignments, structured reports

Patch file: `PHASES-5-6.patch` (apply from the repo root with `git apply`).

## 1. Scout accounts (migration `016_scout_accounts_and_evaluations`)

- New `recruit_scout_accounts` table links an `hr_staff` record to the
  authenticated user (`user_key`/`forge_account_id`), unique per club on
  both `staff_id` and `user_id`. RLS enabled.
- `recruit_scout_assignments` gains status `in_progress`,
  `observation_note` and `completed_at`.
- `recruit_scout_reports` gains nine 1-10 ratings (first touch, passing,
  dribbling, finishing, tactical understanding, physical, mental,
  positional suitability, potential), strengths, weaknesses, match
  evidence, recommendation, confidence, `assignment_id` and
  `submitted_at`. The legacy technical/tactical/summary fields remain.
- **Run `npm run db:migrate` before deploying.** Verified against a real
  Postgres instance.

## 2. Assignments (server-side scoping)

- Callers without the manage permission only ever see their own
  assignments, resolved from the verified token via their scout
  account — `?mine=true` filters to it explicitly, `?targetId=` filters
  by player.
- `POST /scouting-assignments/:id/start` moves an assignment to
  `in_progress` (assigned scout or manager only).
- Create validates that the scout, target and fixture exist in the
  club; submit completes the linked assignment in the same transaction.

## 3. Reports (author ownership + structured submission)

- The author is stamped from the token; clients can no longer send
  `authorId`. Only the author edits a draft; a submitted report is
  locked.
- `POST /:id/submit` requires a target, summary, recommendation,
  confidence and at least one rating; it now needs the manage
  permission (the author submits their own work).
- Visibility: scouts see only their own reports; reviewers see all
  submitted reports plus their own drafts. `?targetId=` /
  `?assignmentId=` filters added.
- New `/scouts` endpoints (`GET /scouts`, `POST /scouts/link`,
  `GET/POST /scouts/me`, `POST /scouts/me/link`) let a manager link a
  staff record to a user, or a scout link their own account.

## 4. Role fix

The `staff` role bundle gains `recruit.restricted.targets.*` and
`recruit.restricted.scouting-reports.*`. `recruit.*` never covers
`restricted.*`, so staff previously got 403s on targets and reports.

## 5. Frontend

- `AssignmentsWorkspace` (My assignments / All tabs, Start/Complete,
  observation notes) replaces `DepartmentPage` on the Assignments page.
- `ReportsWorkspace` + `scouting-report-evaluation` form: nine ratings,
  strengths/weaknesses, match evidence, recommendation, confidence and
  assignment link; drafts editable, submit locks.
- `ScoutReportDetail` renders the structured fields; `CandidateProfile`
  loads reports and assignments per player (`?targetId=`) instead of
  fetching every record in the club.

## Verification

- Backend `tsc` clean; 90 recruitment unit tests + full shared suite
  pass (one matcher test updated to assert the new staff grants).
- Migration applied and verified against real Postgres (table, unique
  constraints, RLS).
- Frontend: 187 vitest tests pass; both workspaces bundle cleanly.
