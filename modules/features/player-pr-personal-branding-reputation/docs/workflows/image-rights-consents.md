# ImageRightsConsents workflow — player pr personal branding reputation

Route base: `/image-rights-consents` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `expired` → `withdrawn`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_IMAGE_RIGHTS_CONSENTS_INVALID_TRANSITION`.

## Actions

- `image-rights-consents.create`
- `image-rights-consents.update`

## Events

`ppr.image_rights_consents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
