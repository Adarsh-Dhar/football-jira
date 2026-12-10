# RoomAllocations workflow — travel accommodation relocation

Route base: `/room-allocations` under `/modules/travel-accommodation-relocation`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `room-allocations.create`
- `room-allocations.update`

## Events

`accom.room_allocations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
