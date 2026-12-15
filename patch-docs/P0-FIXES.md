# P0 fixes: club access, matchday eligibility, scheduler, UI state

## 1. Club takeover (modules/forge/club-identity-routes.ts, migration 008)
- `POST /forge/claim-club` no longer lets a verified Atlassian account join an
  existing club by `clubId`. Joining requires a pending, unexpired invitation
  addressed to that exact (installation, cloud, account); it is redeemed
  atomically (invitation consumed + membership created in one statement).
  Roles/permissions come from the invitation, never the request.
- `{ name }` still creates a new club and makes the creator its admin.
- New admin-only endpoints: `POST/GET /forge/club/invitations`,
  `DELETE /forge/club/invitations/:id`. Nobody can grant admin unless they hold it.
- Bootstrap `directory` now lists only clubs that invited the caller.
- Migration `008_forge_club_invitations` creates the table and drops the
  `club_directory_read` policy (the open directory of all clubs).
  **Run `npm run db:migrate` and the DB integration tests before deploying.**

## 2. One eligibility rule set (modules/shared/eligibility)
- `DbMatchdayEligibilityChecker` combines squad status, every current
  availability source, active suspensions (read directly from `elig_suspensions`)
  and open injuries/clearances (read directly from the injury tables).
- `fixture-matchweek-manager` matchday squads now enforce it on create, on
  re-activating a player, and at approval; blocks return explanations.
- The fixture foreign-outbox consumer now re-evaluates eligibility instead of
  excluding the player on ANY injury/squad/elig event.
- Not covered (no data source yet): competition registration, contract/work
  permit. They are returned in `unchecked`.

## 3. Event contract + overwriting availability (squad-player-coordination)
- Consumer now handles `elig.suspension.activated/served/overturned`.
- Availability is superseded per source module, so clearing an injury can no
  longer lift a suspension; selection checks all current rows.
- Fixed `availability.service.create`, which superseded the row it had just
  created.

## 4. Multi-club scheduler (modules/club-job-scheduler.ts, index.ts)
- Clubs = `CLUB_IDS`/`CLUB_ID` plus every club with an active member in
  `platform_forge_user_access`, re-resolved each run. One club failing does not
  stop the others.

## 5. Forge UI
- Dashboard status reflects real endpoint results (live / partial / stale /
  unavailable); the hard-coded green "Live backend" is gone.
- Switching clubs clears dashboard, workspace, selection, edit and create state
  and discards in-flight responses from the previous club.

## Not changed
- `matchday-os/manifest.yml` still points at an ngrok URL: needs your permanent
  HTTPS backend address.
