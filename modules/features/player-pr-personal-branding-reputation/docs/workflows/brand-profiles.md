# BrandProfiles workflow — player pr personal branding reputation

Route base: `/brand-profiles` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_BRAND_PROFILES_INVALID_TRANSITION`.

## Actions

- `brand-profiles.create`
- `brand-profiles.update`

## Events

`ppr.brand_profiles.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
