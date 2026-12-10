# AutomationRules workflow — ai manager automation

Route base: `/automation-rules` under `/modules/ai-manager-automation`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `enabled` → `disabled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AUTOM_AUTOMATION_RULES_INVALID_TRANSITION`.

## Actions

- `automation-rules.approve`
- `automation-rules.create`
- `automation-rules.update`

## Events

`autom.automation_rules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
