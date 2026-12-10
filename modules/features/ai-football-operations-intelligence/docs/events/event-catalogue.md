# Event catalogue — ai football operations intelligence

Domain events emitted by this module (18 types).

| Event key | Name |
|---|---|
| `agents.created` | `aiops.agents.created` |
| `agents.updated` | `aiops.agents.updated` |
| `agents.disabled` | `aiops.agents.disabled` |
| `agents.enabled` | `aiops.agents.enabled` |
| `briefings.created` | `aiops.briefings.created` |
| `briefings.updated` | `aiops.briefings.updated` |
| `briefings.requested` | `aiops.briefings.requested` |
| `briefings.ready` | `aiops.briefings.ready` |
| `queries.created` | `aiops.queries.created` |
| `queries.updated` | `aiops.queries.updated` |
| `queries.received` | `aiops.queries.received` |
| `queries.answered` | `aiops.queries.answered` |
| `queries.refused` | `aiops.queries.refused` |
| `suggestions.created` | `aiops.suggestions.created` |
| `suggestions.updated` | `aiops.suggestions.updated` |
| `suggestions.proposed` | `aiops.suggestions.proposed` |
| `suggestions.accepted` | `aiops.suggestions.accepted` |
| `suggestions.rejected` | `aiops.suggestions.rejected` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
