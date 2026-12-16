/**
 * Contracts & transfers domain state machines. Every enum
 * mirrors the CHECK constraints in migrations 001-009.
 */

// Player contracts
export const CONTRACT_STATUSES = [
  "draft",
  "approved",
  "active",
  "expired",
  "rejected",
] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

export const CONTRACT_STATUS_TRANSITIONS: Record<
  ContractStatus,
  readonly ContractStatus[]
> = {
  draft: ["approved", "expired", "rejected"],
  approved: ["active", "expired"],
  active: ["expired"],
  expired: [],
  rejected: [],
};

// Contract renewals
export const RENEWAL_STATUSES = ["open", "agreed", "declined"] as const;
export type RenewalStatus = (typeof RENEWAL_STATUSES)[number];

export const RENEWAL_STATUS_TRANSITIONS: Record<
  RenewalStatus,
  readonly RenewalStatus[]
> = {
  open: ["agreed", "declined"],
  agreed: [],
  declined: [],
};

// Loans
export const LOAN_STATUSES = ["proposed", "active", "ended"] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export const LOAN_STATUS_TRANSITIONS: Record<
  LoanStatus,
  readonly LoanStatus[]
> = {
  proposed: ["active", "ended"],
  active: ["ended"],
  ended: [],
};

// Transfers
export const TRANSFER_STATUSES = [
  "negotiating",
  "approved",
  "completed",
  "cancelled",
  "rejected",
] as const;
export type TransferStatus = (typeof TRANSFER_STATUSES)[number];

export const TRANSFER_STATUS_TRANSITIONS: Record<
  TransferStatus,
  readonly TransferStatus[]
> = {
  negotiating: ["approved", "cancelled", "rejected"],
  approved: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  rejected: [],
};

// Player registrations
export const REGISTRATION_STATUSES = [
  "pending",
  "submitted",
  "registered",
  "rejected",
] as const;
export type RegistrationStatus =
  (typeof REGISTRATION_STATUSES)[number];

export const REGISTRATION_STATUS_TRANSITIONS: Record<
  RegistrationStatus,
  readonly RegistrationStatus[]
> = {
  pending: ["submitted", "rejected"],
  submitted: ["registered", "rejected"],
  registered: [],
  rejected: [],
};

// Transfer windows
export const TRANSFER_WINDOW_STATUSES = [
  "upcoming",
  "open",
  "closed",
] as const;
export type TransferWindowStatus =
  (typeof TRANSFER_WINDOW_STATUSES)[number];

export const TRANSFER_WINDOW_STATUS_TRANSITIONS: Record<
  TransferWindowStatus,
  readonly TransferWindowStatus[]
> = {
  upcoming: ["open", "closed"],
  open: ["closed"],
  closed: [],
};

// Agent directory
export const AGENT_STATUSES = ["active", "inactive"] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];

export const AGENT_STATUS_TRANSITIONS: Record<
  AgentStatus,
  readonly AgentStatus[]
> = {
  active: ["inactive"],
  inactive: ["active"],
};

// Contract obligations (image rights, bonuses)
export const OBLIGATION_STATUSES = ["pending", "met", "lapsed"] as const;
export type ObligationStatus = (typeof OBLIGATION_STATUSES)[number];

export const OBLIGATION_STATUS_TRANSITIONS: Record<
  ObligationStatus,
  readonly ObligationStatus[]
> = {
  pending: ["met", "lapsed"],
  met: [],
  lapsed: [],
};

// Visa / work permits
export const WORK_PERMIT_STATUSES = [
  "pending",
  "granted",
  "refused",
  "expired",
] as const;
export type WorkPermitStatus = (typeof WORK_PERMIT_STATUSES)[number];

export const WORK_PERMIT_STATUS_TRANSITIONS: Record<
  WorkPermitStatus,
  readonly WorkPermitStatus[]
> = {
  pending: ["granted", "refused", "expired"],
  granted: ["expired"],
  refused: [],
  expired: [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
