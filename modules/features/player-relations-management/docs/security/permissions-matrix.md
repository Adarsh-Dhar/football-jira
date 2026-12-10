# Permissions matrix — player relations management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `rel.restricted.meetings.read` |
| `Manage` | `rel.restricted.meetings.manage` |
| `Read` | `rel.restricted.feedback-sessions.read` |
| `Manage` | `rel.restricted.feedback-sessions.manage` |
| `Read` | `rel.restricted.concerns-requests.read` |
| `Manage` | `rel.restricted.concerns-requests.manage` |
| `Read` | `rel.restricted.grievances.read` |
| `Manage` | `rel.restricted.grievances.manage` |
| `Read` | `rel.leadership-group.read` |
| `Manage` | `rel.leadership-group.manage` |
| `Read` | `rel.development-objectives.read` |
| `Manage` | `rel.development-objectives.manage` |
| `Read` | `rel.mentoring.read` |
| `Manage` | `rel.mentoring.manage` |
| `Read` | `rel.restricted.agent-communications.read` |
| `Manage` | `rel.restricted.agent-communications.manage` |
| `Read` | `rel.restricted.contract-discussions.read` |
| `Manage` | `rel.restricted.contract-discussions.manage` |
| `Read` | `rel.surveys.read` |
| `Manage` | `rel.surveys.manage` |
| `Read` | `rel.restricted.survey-responses.read` |
| `Manage` | `rel.restricted.survey-responses.manage` |
| `Read` | `rel.recognitions.read` |
| `Manage` | `rel.recognitions.manage` |
| `Read` | `rel.restricted.exit-interviews.read` |
| `Manage` | `rel.restricted.exit-interviews.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
