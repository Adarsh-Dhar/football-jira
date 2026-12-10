# VisaApplications workflow — travel accommodation relocation

Route base: `/visa-applications` under `/modules/travel-accommodation-relocation`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `submitted` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ACCOM_VISA_APPLICATIONS_INVALID_TRANSITION`.

## Actions

- `visa-applications.create`
- `visa-applications.update`

## Events

`accom.visa_applications.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
