# EquipmentShipments workflow — travel logistics management

Route base: `/equipment-shipments` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`packed` → `in_transit` → `delivered`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_EQUIPMENT_SHIPMENTS_INVALID_TRANSITION`.

## Actions

- `equipment-shipments.create`
- `equipment-shipments.update`

## Events

`logi.equipment_shipments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
