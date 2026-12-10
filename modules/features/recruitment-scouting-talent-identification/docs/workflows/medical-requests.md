# MedicalRequests workflow — recruitment scouting talent identification

Route base: `/medical-requests` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `scheduled` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_MEDICAL_REQUESTS_INVALID_TRANSITION`.

## Actions

- `medical-requests.create`
- `medical-requests.update`

## Events

`recruit.medical_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
