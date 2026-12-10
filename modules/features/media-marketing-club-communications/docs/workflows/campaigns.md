# Campaigns workflow — media marketing club communications

Route base: `/campaigns` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_CAMPAIGNS_INVALID_TRANSITION`.

## Actions

- `campaigns.approve`
- `campaigns.create`
- `campaigns.update`

## Events

`mktg.campaigns.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
