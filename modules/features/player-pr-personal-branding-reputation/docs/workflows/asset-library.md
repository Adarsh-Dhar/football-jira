# AssetLibrary workflow — player pr personal branding reputation

Route base: `/asset-library` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`pending_consent` → `approved` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_ASSET_LIBRARY_INVALID_TRANSITION`.

## Actions

- `asset-library.create`
- `asset-library.update`

## Events

`ppr.asset_library.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
