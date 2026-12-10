# HospitalityPackages workflow — club events hospitality community engagement

Route base: `/hospitality-packages` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `on_sale` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_HOSPITALITY_PACKAGES_INVALID_TRANSITION`.

## Actions

- `hospitality-packages.create`
- `hospitality-packages.update`

## Events

`cevent.hospitality_packages.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
