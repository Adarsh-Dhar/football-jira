# GpsImports workflow — player performance sports science

Route base: `/gps-imports` under `/modules/player-performance-sports-science`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `processed` → `failed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PERF_GPS_IMPORTS_INVALID_TRANSITION`.

## Actions

- `gps-imports.create`
- `gps-imports.update`

## Events

`perf.gps_imports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
