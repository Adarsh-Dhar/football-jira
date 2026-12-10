# Event catalogue — department management

Domain events emitted by this module (14 types).

| Event key | Name |
|---|---|
| `departments.created` | `dept.department.created` |
| `departments.updated` | `dept.department.updated` |
| `departments.statusChanged` | `dept.department.status_changed` |
| `members.created` | `dept.member.created` |
| `members.updated` | `dept.member.updated` |
| `members.ended` | `dept.member.ended` |
| `responsibilities.created` | `dept.responsibility.created` |
| `responsibilities.updated` | `dept.responsibility.updated` |
| `objectives.created` | `dept.objective.created` |
| `objectives.updated` | `dept.objective.updated` |
| `objectives.statusChanged` | `dept.objective.status_changed` |
| `crossDepartmentRequests.created` | `dept.cross_department_request.created` |
| `crossDepartmentRequests.updated` | `dept.cross_department_request.updated` |
| `crossDepartmentRequests.statusChanged` | `dept.cross_department_request.status_changed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
