# cross-department-dependency-engine

Status: scaffold (all endpoints return 501).
Guide source: Navigation and section 3 (Dependencies).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Shared workflow events | `/event-types` | `dep_event_types` | |
| Departments affected by an event | `/dependency-rules` | `dep_dependency_rules` | |
| Cross-department dependencies | `/dependencies` | `dep_dependencies` | |
| Event dispatch | `/occurrences` | `dep_occurrences` | |

Not built: services, repositories, jobs, events, integrations, tests.
