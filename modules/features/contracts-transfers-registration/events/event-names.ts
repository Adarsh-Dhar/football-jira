export const CTR_EVENT_NAMES = {
  contracts: {
    created: "ctr.contract.created",
    updated: "ctr.contract.updated",
    approved: "ctr.contract.approved",
    rejected: "ctr.contract.rejected",
    activated: "ctr.contract.activated",
    expired: "ctr.contract.expired",
  },
  renewals: {
    created: "ctr.renewal.created",
    updated: "ctr.renewal.updated",
    agreed: "ctr.renewal.agreed",
    declined: "ctr.renewal.declined",
  },
  loans: {
    created: "ctr.loan.created",
    updated: "ctr.loan.updated",
    activated: "ctr.loan.activated",
    ended: "ctr.loan.ended",
  },
  transfers: {
    created: "ctr.transfer.created",
    updated: "ctr.transfer.updated",
    approved: "ctr.transfer.approved",
    rejected: "ctr.transfer.rejected",
    completed: "ctr.transfer.completed",
    cancelled: "ctr.transfer.cancelled",
  },
  registrations: {
    created: "ctr.registration.created",
    updated: "ctr.registration.updated",
    submitted: "ctr.registration.submitted",
    registered: "ctr.registration.registered",
    rejected: "ctr.registration.rejected",
  },
  transferWindows: {
    created: "ctr.transfer_window.created",
    updated: "ctr.transfer_window.updated",
    opened: "ctr.transfer_window.opened",
    closed: "ctr.transfer_window.closed",
  },
  agents: {
    created: "ctr.agent.created",
    updated: "ctr.agent.updated",
    activated: "ctr.agent.activated",
    deactivated: "ctr.agent.deactivated",
  },
  obligations: {
    created: "ctr.obligation.created",
    updated: "ctr.obligation.updated",
    met: "ctr.obligation.met",
    lapsed: "ctr.obligation.lapsed",
  },
  workPermits: {
    created: "ctr.work_permit.created",
    updated: "ctr.work_permit.updated",
    granted: "ctr.work_permit.granted",
    refused: "ctr.work_permit.refused",
    expired: "ctr.work_permit.expired",
  },
  // Cross-module availability signals consumed by
  // squad-player-coordination (see its external-status
  // consumer). Emitted alongside the domain events above.
  squadSignals: {
    playerReleased: "ctr.player.released",
    loanStarted: "ctr.loan.started",
    loanCompleted: "ctr.loan.completed",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CtrEventName =
  DeepValueOf<typeof CTR_EVENT_NAMES>;
