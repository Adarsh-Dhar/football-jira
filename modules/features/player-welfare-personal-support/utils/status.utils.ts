/**
 * player-welfare-personal-support domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// CareerDevelopment
export const CAREER_DEVELOPMENT_STATUSES = [
  "active",
  "completed",
] as const;
export type CareerDevelopmentStatus = (typeof CAREER_DEVELOPMENT_STATUSES)[number];

export const CAREER_DEVELOPMENT_STATUS_TRANSITIONS: Record<
  CareerDevelopmentStatus,
  readonly string[]
> = {
  "active": ["completed"],
  "completed": [],
};

// CheckIns
export const CHECK_INS_STATUSES = [
  "scheduled",
  "completed",
  "missed",
] as const;
export type CheckInsStatus = (typeof CHECK_INS_STATUSES)[number];

export const CHECK_INS_STATUS_TRANSITIONS: Record<
  CheckInsStatus,
  readonly string[]
> = {
  "scheduled": ["completed", "missed"],
  "completed": [],
  "missed": ["scheduled", "completed"],
};

// CounsellingAppointments
export const COUNSELLING_APPOINTMENTS_STATUSES = [
  "scheduled",
  "attended",
  "cancelled",
] as const;
export type CounsellingAppointmentsStatus = (typeof COUNSELLING_APPOINTMENTS_STATUSES)[number];

export const COUNSELLING_APPOINTMENTS_STATUS_TRANSITIONS: Record<
  CounsellingAppointmentsStatus,
  readonly string[]
> = {
  "scheduled": ["attended", "cancelled"],
  "attended": ["scheduled", "cancelled"],
  "cancelled": [],
};

// FamilySupport
export const FAMILY_SUPPORT_STATUSES = [
  "requested",
  "in_progress",
  "done",
] as const;
export type FamilySupportStatus = (typeof FAMILY_SUPPORT_STATUSES)[number];

export const FAMILY_SUPPORT_STATUS_TRANSITIONS: Record<
  FamilySupportStatus,
  readonly string[]
> = {
  "requested": ["in_progress", "done"],
  "in_progress": ["requested", "done"],
  "done": [],
};

// Grievances
export const GRIEVANCES_STATUSES = [
  "received",
  "under_review",
  "resolved",
  "closed",
] as const;
export type GrievancesStatus = (typeof GRIEVANCES_STATUSES)[number];

export const GRIEVANCES_STATUS_TRANSITIONS: Record<
  GrievancesStatus,
  readonly string[]
> = {
  "received": ["under_review", "resolved", "closed"],
  "under_review": ["received", "resolved", "closed"],
  "resolved": [],
  "closed": [],
};

// LanguageSupport
export const LANGUAGE_SUPPORT_STATUSES = [
  "active",
  "completed",
] as const;
export type LanguageSupportStatus = (typeof LANGUAGE_SUPPORT_STATUSES)[number];

export const LANGUAGE_SUPPORT_STATUS_TRANSITIONS: Record<
  LanguageSupportStatus,
  readonly string[]
> = {
  "active": ["completed"],
  "completed": [],
};

// Profiles
export const PROFILES_STATUSES = [
  "active",
  "closed",
] as const;
export type ProfilesStatus = (typeof PROFILES_STATUSES)[number];

export const PROFILES_STATUS_TRANSITIONS: Record<
  ProfilesStatus,
  readonly string[]
> = {
  "active": ["closed"],
  "closed": [],
};

// RelocationAssistance
export const RELOCATION_ASSISTANCE_STATUSES = [
  "planned",
  "in_progress",
  "complete",
] as const;
export type RelocationAssistanceStatus = (typeof RELOCATION_ASSISTANCE_STATUSES)[number];

export const RELOCATION_ASSISTANCE_STATUS_TRANSITIONS: Record<
  RelocationAssistanceStatus,
  readonly string[]
> = {
  "planned": ["in_progress", "complete"],
  "in_progress": ["planned", "complete"],
  "complete": ["planned", "in_progress"],
};

// RetirementTransition
export const RETIREMENT_TRANSITION_STATUSES = [
  "planned",
  "active",
  "completed",
] as const;
export type RetirementTransitionStatus = (typeof RETIREMENT_TRANSITION_STATUSES)[number];

export const RETIREMENT_TRANSITION_STATUS_TRANSITIONS: Record<
  RetirementTransitionStatus,
  readonly string[]
> = {
  "planned": ["active", "completed"],
  "active": ["planned", "completed"],
  "completed": [],
};

// SupportRequests
export const SUPPORT_REQUESTS_STATUSES = [
  "received",
  "assigned",
  "in_progress",
  "closed",
] as const;
export type SupportRequestsStatus = (typeof SUPPORT_REQUESTS_STATUSES)[number];

export const SUPPORT_REQUESTS_STATUS_TRANSITIONS: Record<
  SupportRequestsStatus,
  readonly string[]
> = {
  "received": ["assigned", "in_progress", "closed"],
  "assigned": ["received", "in_progress", "closed"],
  "in_progress": ["received", "assigned", "closed"],
  "closed": [],
};

// WorkloadConcerns
export const WORKLOAD_CONCERNS_STATUSES = [
  "flagged",
  "acknowledged",
  "closed",
] as const;
export type WorkloadConcernsStatus = (typeof WORKLOAD_CONCERNS_STATUSES)[number];

export const WORKLOAD_CONCERNS_STATUS_TRANSITIONS: Record<
  WorkloadConcernsStatus,
  readonly string[]
> = {
  "flagged": ["acknowledged", "closed"],
  "acknowledged": ["flagged", "closed"],
  "closed": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
