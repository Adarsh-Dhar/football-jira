# BrandPartnerships workflow — player pr personal branding reputation

Route base: `/brand-partnerships` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_BRAND_PARTNERSHIPS_INVALID_TRANSITION`.

## Actions

- `brand-partnerships.create`
- `brand-partnerships.update`

## Events

`ppr.brand_partnerships.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
