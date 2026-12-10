# EmergencyContacts workflow — squad player coordination

Route base: `/emergency-contacts` under `/modules/squad-player-coordination`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `emergency-contacts.create`
- `emergency-contacts.update`

## Events

`squad.emergency_contacts.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
