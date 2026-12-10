# Event catalogue — cross department dependency engine

Domain events emitted by this module (16 types).

| Event key | Name |
|---|---|
| `eventTypes.created` | `dep.event_type.created` |
| `eventTypes.updated` | `dep.event_type.updated` |
| `eventTypes.statusChanged` | `dep.event_type.status_changed` |
| `dependencyRules.created` | `dep.dependency_rule.created` |
| `dependencyRules.updated` | `dep.dependency_rule.updated` |
| `dependencyRules.activated` | `dep.dependency_rule.activated` |
| `dependencyRules.retired` | `dep.dependency_rule.retired` |
| `dependencies.created` | `dep.dependency.created` |
| `dependencies.updated` | `dep.dependency.updated` |
| `dependencies.resolved` | `dep.dependency.resolved` |
| `dependencies.blocked` | `dep.dependency.blocked` |
| `occurrences.received` | `dep.occurrence.received` |
| `occurrences.updated` | `dep.occurrence.updated` |
| `occurrences.dispatched` | `dep.occurrence.dispatched` |
| `occurrences.dispatchFailed` | `dep.occurrence.dispatch_failed` |
| `occurrences.retried` | `dep.occurrence.retried` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
