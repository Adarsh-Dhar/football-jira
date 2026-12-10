# Event catalogue — suspension player eligibility management

Domain events emitted by this module (35 types).

| Event key | Name |
|---|---|
| `cardEvents.recorded` | `elig.card_event.recorded` |
| `cardEvents.updated` | `elig.card_event.updated` |
| `thresholdRules.created` | `elig.threshold_rule.created` |
| `thresholdRules.updated` | `elig.threshold_rule.updated` |
| `thresholdRules.approved` | `elig.threshold_rule.approved` |
| `thresholdRules.rejected` | `elig.threshold_rule.rejected` |
| `thresholdRules.superseded` | `elig.threshold_rule.superseded` |
| `suspensions.created` | `elig.suspension.created` |
| `suspensions.updated` | `elig.suspension.updated` |
| `suspensions.calculated` | `elig.suspension.calculated` |
| `suspensions.activated` | `elig.suspension.activated` |
| `suspensions.served` | `elig.suspension.served` |
| `suspensions.overturned` | `elig.suspension.overturned` |
| `suspensionMatches.created` | `elig.suspension_match.created` |
| `suspensionMatches.updated` | `elig.suspension_match.updated` |
| `suspensionMatches.served` | `elig.suspension_match.served` |
| `appeals.created` | `elig.appeal.created` |
| `appeals.updated` | `elig.appeal.updated` |
| `appeals.upheld` | `elig.appeal.upheld` |
| `appeals.rejected` | `elig.appeal.rejected` |
| `eligibilityChecks.created` | `elig.eligibility_check.created` |
| `eligibilityChecks.updated` | `elig.eligibility_check.updated` |
| `eligibilityChecks.completed` | `elig.eligibility_check.completed` |
| `internalRestrictions.created` | `elig.internal_restriction.created` |
| `internalRestrictions.updated` | `elig.internal_restriction.updated` |
| `internalRestrictions.approved` | `elig.internal_restriction.approved` |
| `internalRestrictions.rejected` | `elig.internal_restriction.rejected` |
| `internalRestrictions.lifted` | `elig.internal_restriction.lifted` |
| `squadAlerts.created` | `elig.squad_alert.created` |
| `squadAlerts.updated` | `elig.squad_alert.updated` |
| `squadAlerts.acknowledged` | `elig.squad_alert.acknowledged` |
| `squadAlerts.resolved` | `elig.squad_alert.resolved` |
| `reports.created` | `elig.report.created` |
| `reports.updated` | `elig.report.updated` |
| `reports.generated` | `elig.report.generated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
