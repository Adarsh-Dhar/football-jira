# SCOUT DESK - Phase 7: shortlists and player comparison

Adds shortlist membership (previously missing: shortlists held no players)
and a comparison that is built only from submitted scouting reports.

See the "Phase 7" section of `matchday-os/NAVIGATION.md` for the API.

## Apply
```
cd football-jira-main
git apply --check scout-desk-phase-7.patch
git apply scout-desk-phase-7.patch
cd modules && npm run db:migrate      # applies 018
```

## Verified
- `tsc --noEmit` clean; backend unit tests and frontend tests pass.
- Migration 018 and the new queries run on PostgreSQL 16 with row-level
  security: `shortlist-membership.integration.test.ts` (5 tests) plus the
  existing recruitment integration tests (17) pass.

## Not changed
- Role mapping (Phase 11): admin/staff still stand in for Head Scout / Scout.
- Jira (Phases 8-9) and Rovo/MCP (Phase 10) are untouched.
- No "Add to shortlist" button on the player profile yet; players are added
  from the Shortlists screen.
