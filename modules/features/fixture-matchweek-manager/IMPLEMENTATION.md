# Remaining Implementation — fixture-matchweek-manager

## Remaining Work

- [ ] `integrations/` — add external competition-calendar sync or match-report publishing if required by the specification.
- [ ] Consume competition rules from `match-officials-competition-administration` if required (currently a possible future addition).
- [ ] Add DB-backed integration tests for migrations, seeds and fixture-to-matchweek-to-report flows.

## Phase 00 update — shared eligibility

- `services/matchday-squad.service.ts` now evaluates every squad create/finalise through `shared/eligibility` (`DbMatchdayEligibilityChecker`) inside a transaction with a per-player advisory lock (`acquireEligibilityLock`), so a player cannot become ineligible between validation and final approval undetected.
- The shared checker now also consumes `ctr_registrations`, `ctr_contracts`, `ctr_work_permits` and `comp_competition_rules` (competition-scoped requirements via `requires.player_registration` / `requires.player_contract` / `requires.work_permit` rule keys). Missing tables land in `unchecked`, never silently pass.
