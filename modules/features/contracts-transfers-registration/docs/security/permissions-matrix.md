# Permissions matrix — contracts transfers registration

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `ctr.restricted.contracts.read` |
| `Manage` | `ctr.restricted.contracts.manage` |
| `Approve` | `ctr.restricted.contracts.approve` |
| `Read` | `ctr.restricted.renewals.read` |
| `Manage` | `ctr.restricted.renewals.manage` |
| `Read` | `ctr.restricted.loans.read` |
| `Manage` | `ctr.restricted.loans.manage` |
| `Read` | `ctr.restricted.transfers.read` |
| `Manage` | `ctr.restricted.transfers.manage` |
| `Approve` | `ctr.restricted.transfers.approve` |
| `Read` | `ctr.registrations.read` |
| `Manage` | `ctr.registrations.manage` |
| `Approve` | `ctr.registrations.approve` |
| `Read` | `ctr.transfer-windows.read` |
| `Manage` | `ctr.transfer-windows.manage` |
| `Read` | `ctr.restricted.agents.read` |
| `Manage` | `ctr.restricted.agents.manage` |
| `Read` | `ctr.restricted.obligations.read` |
| `Manage` | `ctr.restricted.obligations.manage` |
| `Read` | `ctr.restricted.work-permits.read` |
| `Manage` | `ctr.restricted.work-permits.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
