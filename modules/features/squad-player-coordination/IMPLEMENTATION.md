# Remaining Implementation — squad-player-coordination

## Remaining Work

- [ ] `integrations/` — add external provider integrations if required by the specification; no provider integration is currently required.
- [ ] Add service-level DB-backed integration tests for multi-step flows.

## Phase 00 update — shared eligibility

- `services/selection.service.ts` replaced its private availability-only check with `DbMatchdayEligibilityChecker` from `shared/eligibility`, evaluated under a transaction + advisory lock at create, approval and finalisation.
- Eligibility now covers squad status, availability, suspensions, injuries/clearances, competition registrations, contracts and work permits per competition rules; blockers, warnings and `unchecked` sources are returned for the UI.
