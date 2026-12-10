# SystemLinks workflow — medical performance coordination

Route base: `/system-links` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `revoked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_SYSTEM_LINKS_INVALID_TRANSITION`.

## Actions

- `system-links.create`
- `system-links.update`

## Events

`medp.system_links.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
