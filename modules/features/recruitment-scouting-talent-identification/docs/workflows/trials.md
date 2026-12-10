# Trials workflow — recruitment scouting talent identification

Route base: `/trials` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_TRIALS_INVALID_TRANSITION`.

## Actions

- `trials.create`
- `trials.update`

## Events

`recruit.trials.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
