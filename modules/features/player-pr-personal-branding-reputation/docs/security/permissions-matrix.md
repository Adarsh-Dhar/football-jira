# Permissions matrix — player pr personal branding reputation

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `ppr.brand-profiles.read` |
| `Manage` | `ppr.brand-profiles.manage` |
| `Read` | `ppr.media-requests.read` |
| `Manage` | `ppr.media-requests.manage` |
| `Approve` | `ppr.media-requests.approve` |
| `Read` | `ppr.media-appearances.read` |
| `Manage` | `ppr.media-appearances.manage` |
| `Read` | `ppr.briefings.read` |
| `Manage` | `ppr.briefings.manage` |
| `Read` | `ppr.media-training.read` |
| `Manage` | `ppr.media-training.manage` |
| `Read` | `ppr.content-calendar.read` |
| `Manage` | `ppr.content-calendar.manage` |
| `Approve` | `ppr.content-calendar.approve` |
| `Read` | `ppr.restricted.reputation-incidents.read` |
| `Manage` | `ppr.restricted.reputation-incidents.manage` |
| `Read` | `ppr.restricted.statements.read` |
| `Manage` | `ppr.restricted.statements.manage` |
| `Approve` | `ppr.restricted.statements.approve` |
| `Read` | `ppr.sponsor-obligations.read` |
| `Manage` | `ppr.sponsor-obligations.manage` |
| `Read` | `ppr.brand-partnerships.read` |
| `Manage` | `ppr.brand-partnerships.manage` |
| `Read` | `ppr.asset-library.read` |
| `Manage` | `ppr.asset-library.manage` |
| `Read` | `ppr.restricted.image-rights-consents.read` |
| `Manage` | `ppr.restricted.image-rights-consents.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
