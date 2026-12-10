# TravellerManifest workflow — travel logistics management

Route base: `/traveller-manifest` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`confirmed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_TRAVELLER_MANIFEST_INVALID_TRANSITION`.

## Actions

- `traveller-manifest.create`
- `traveller-manifest.update`

## Events

`logi.traveller_manifest.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
