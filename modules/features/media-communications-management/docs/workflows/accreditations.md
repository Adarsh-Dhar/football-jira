# Accreditations workflow — media communications management

Route base: `/accreditations` under `/modules/media-communications-management`.

## Lifecycle

Status values (DB CHECK constraint):

`applied` → `approved` → `declined`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDIA_ACCREDITATIONS_INVALID_TRANSITION`.

## Actions

- `accreditations.approve`
- `accreditations.create`
- `accreditations.update`

## Events

`media.accreditations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
