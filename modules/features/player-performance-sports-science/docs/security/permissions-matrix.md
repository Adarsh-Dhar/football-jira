# Permissions matrix — player performance sports science

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `perf.gps-imports.read` |
| `Manage` | `perf.gps-imports.manage` |
| `Read` | `perf.training-loads.read` |
| `Manage` | `perf.training-loads.manage` |
| `Read` | `perf.workload-alerts.read` |
| `Manage` | `perf.workload-alerts.manage` |
| `Read` | `perf.fitness-tests.read` |
| `Manage` | `perf.fitness-tests.manage` |
| `Read` | `perf.fitness-results.read` |
| `Manage` | `perf.fitness-results.manage` |
| `Read` | `perf.programmes.read` |
| `Manage` | `perf.programmes.manage` |
| `Read` | `perf.objectives.read` |
| `Manage` | `perf.objectives.manage` |
| `Read` | `perf.review-meetings.read` |
| `Manage` | `perf.review-meetings.manage` |
| `Read` | `perf.recovery-activities.read` |
| `Manage` | `perf.recovery-activities.manage` |
| `Read` | `perf.match-summaries.read` |
| `Manage` | `perf.match-summaries.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
