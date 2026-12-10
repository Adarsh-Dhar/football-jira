# cross-department-dependency-engine

Status: implemented (services, repositories, events, jobs, seeds, unit tests).
Guide source: Navigation and section 3 (Dependencies).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Shared workflow events | `/event-types` | `dep_event_types` | |
| Departments affected by an event | `/dependency-rules` | `dep_dependency_rules` | |
| Cross-department dependencies | `/dependencies` | `dep_dependencies` | |
| Event dispatch | `/occurrences` | `dep_occurrences` | |

