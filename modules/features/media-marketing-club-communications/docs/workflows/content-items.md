# ContentItems workflow — media marketing club communications

Route base: `/content-items` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `published`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_CONTENT_ITEMS_INVALID_TRANSITION`.

## Actions

- `content-items.approve`
- `content-items.create`
- `content-items.publish`
- `content-items.update`

## Events

`mktg.content_items.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
