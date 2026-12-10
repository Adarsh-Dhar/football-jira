# Event catalogue — contracts transfers registration

Domain events emitted by this module (43 types).

| Event key | Name |
|---|---|
| `contracts.created` | `ctr.contract.created` |
| `contracts.updated` | `ctr.contract.updated` |
| `contracts.approved` | `ctr.contract.approved` |
| `contracts.activated` | `ctr.contract.activated` |
| `contracts.expired` | `ctr.contract.expired` |
| `renewals.created` | `ctr.renewal.created` |
| `renewals.updated` | `ctr.renewal.updated` |
| `renewals.agreed` | `ctr.renewal.agreed` |
| `renewals.declined` | `ctr.renewal.declined` |
| `loans.created` | `ctr.loan.created` |
| `loans.updated` | `ctr.loan.updated` |
| `loans.activated` | `ctr.loan.activated` |
| `loans.ended` | `ctr.loan.ended` |
| `transfers.created` | `ctr.transfer.created` |
| `transfers.updated` | `ctr.transfer.updated` |
| `transfers.approved` | `ctr.transfer.approved` |
| `transfers.completed` | `ctr.transfer.completed` |
| `transfers.cancelled` | `ctr.transfer.cancelled` |
| `registrations.created` | `ctr.registration.created` |
| `registrations.updated` | `ctr.registration.updated` |
| `registrations.submitted` | `ctr.registration.submitted` |
| `registrations.registered` | `ctr.registration.registered` |
| `registrations.rejected` | `ctr.registration.rejected` |
| `transferWindows.created` | `ctr.transfer_window.created` |
| `transferWindows.updated` | `ctr.transfer_window.updated` |
| `transferWindows.opened` | `ctr.transfer_window.opened` |
| `transferWindows.closed` | `ctr.transfer_window.closed` |
| `agents.created` | `ctr.agent.created` |
| `agents.updated` | `ctr.agent.updated` |
| `agents.activated` | `ctr.agent.activated` |
| `agents.deactivated` | `ctr.agent.deactivated` |
| `obligations.created` | `ctr.obligation.created` |
| `obligations.updated` | `ctr.obligation.updated` |
| `obligations.met` | `ctr.obligation.met` |
| `obligations.lapsed` | `ctr.obligation.lapsed` |
| `workPermits.created` | `ctr.work_permit.created` |
| `workPermits.updated` | `ctr.work_permit.updated` |
| `workPermits.granted` | `ctr.work_permit.granted` |
| `workPermits.refused` | `ctr.work_permit.refused` |
| `workPermits.expired` | `ctr.work_permit.expired` |
| `squadSignals.playerReleased` | `ctr.player.released` |
| `squadSignals.loanStarted` | `ctr.loan.started` |
| `squadSignals.loanCompleted` | `ctr.loan.completed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
