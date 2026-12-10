# Targets workflow — recruitment scouting talent identification

Route base: `/targets` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`discovered` → `monitoring` → `shortlisted` → `rejected` → `signed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_TARGETS_INVALID_TRANSITION`.

## Actions

- `targets.create`
- `targets.update`

## Events

`recruit.targets.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
