# contracts-transfers-registration

Status: scaffold (all endpoints return 501).
Guide source: Section 10.

| Guide item | Route | Table | Access |
|---|---|---|---|
| Contract registry; Contract expiry alerts; Contract approvals; Document management | `/contracts` | `ctr_contracts` | restricted |
| Renewal tracking | `/renewals` | `ctr_renewals` | restricted |
| Loan management | `/loans` | `ctr_loans` | restricted |
| Transfer tracking | `/transfers` | `ctr_transfers` | restricted |
| Registration management | `/registrations` | `ctr_registrations` | |
| Transfer windows | `/transfer-windows` | `ctr_transfer_windows` | |
| Agent directory | `/agents` | `ctr_agents` | restricted |
| Image rights; Bonus obligations | `/obligations` | `ctr_obligations` | restricted |
| Visa and work permits | `/work-permits` | `ctr_work_permits` | restricted |

Not built: services, repositories, jobs, events, integrations, tests.
