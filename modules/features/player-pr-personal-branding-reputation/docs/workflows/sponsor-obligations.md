# SponsorObligations workflow — player pr personal branding reputation

Route base: `/sponsor-obligations` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `completed` → `missed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_SPONSOR_OBLIGATIONS_INVALID_TRANSITION`.

## Actions

- `sponsor-obligations.create`
- `sponsor-obligations.update`

## Events

`ppr.sponsor_obligations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
