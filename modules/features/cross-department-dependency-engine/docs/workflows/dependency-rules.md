# DependencyRules workflow — cross department dependency engine

Route base: `/dependency-rules` under `/modules/cross-department-dependency-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEP_DEPENDENCY_RULES_INVALID_TRANSITION`.

## Actions

- `dependency-rules.create`
- `dependency-rules.update`

## Events

`dep.dependency_rules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
