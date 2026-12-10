/**
 * player-relations-management domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// ConcernsRequests
export const CONCERNS_REQUESTS_STATUSES = [
  "open",
  "in_progress",
  "resolved",
] as const;
export type ConcernsRequestsStatus = (typeof CONCERNS_REQUESTS_STATUSES)[number];

export const CONCERNS_REQUESTS_STATUS_TRANSITIONS: Record<
  ConcernsRequestsStatus,
  readonly string[]
> = {
  "open": ["in_progress", "resolved"],
  "in_progress": ["open", "resolved"],
  "resolved": [],
};

// ContractDiscussions
export const CONTRACT_DISCUSSIONS_STATUSES = [
  "planned",
  "held",
  "cancelled",
] as const;
export type ContractDiscussionsStatus = (typeof CONTRACT_DISCUSSIONS_STATUSES)[number];

export const CONTRACT_DISCUSSIONS_STATUS_TRANSITIONS: Record<
  ContractDiscussionsStatus,
  readonly string[]
> = {
  "planned": ["held", "cancelled"],
  "held": ["planned", "cancelled"],
  "cancelled": [],
};

// DevelopmentObjectives
export const DEVELOPMENT_OBJECTIVES_STATUSES = [
  "active",
  "achieved",
  "dropped",
] as const;
export type DevelopmentObjectivesStatus = (typeof DEVELOPMENT_OBJECTIVES_STATUSES)[number];

export const DEVELOPMENT_OBJECTIVES_STATUS_TRANSITIONS: Record<
  DevelopmentObjectivesStatus,
  readonly string[]
> = {
  "active": ["achieved", "dropped"],
  "achieved": ["active", "dropped"],
  "dropped": ["active", "achieved"],
};

// ExitInterviews
export const EXIT_INTERVIEWS_STATUSES = [
  "scheduled",
  "held",
] as const;
export type ExitInterviewsStatus = (typeof EXIT_INTERVIEWS_STATUSES)[number];

export const EXIT_INTERVIEWS_STATUS_TRANSITIONS: Record<
  ExitInterviewsStatus,
  readonly string[]
> = {
  "scheduled": ["held"],
  "held": ["scheduled"],
};

// FeedbackSessions
export const FEEDBACK_SESSIONS_STATUSES = [
  "scheduled",
  "held",
] as const;
export type FeedbackSessionsStatus = (typeof FEEDBACK_SESSIONS_STATUSES)[number];

export const FEEDBACK_SESSIONS_STATUS_TRANSITIONS: Record<
  FeedbackSessionsStatus,
  readonly string[]
> = {
  "scheduled": ["held"],
  "held": ["scheduled"],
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

// LeadershipGroup
export const LEADERSHIP_GROUP_STATUSES = [
  "active",
  "ended",
] as const;
export type LeadershipGroupStatus = (typeof LEADERSHIP_GROUP_STATUSES)[number];

export const LEADERSHIP_GROUP_STATUS_TRANSITIONS: Record<
  LeadershipGroupStatus,
  readonly string[]
> = {
  "active": ["ended"],
  "ended": [],
};

// Meetings
export const MEETINGS_STATUSES = [
  "scheduled",
  "held",
  "cancelled",
] as const;
export type MeetingsStatus = (typeof MEETINGS_STATUSES)[number];

export const MEETINGS_STATUS_TRANSITIONS: Record<
  MeetingsStatus,
  readonly string[]
> = {
  "scheduled": ["held", "cancelled"],
  "held": ["scheduled", "cancelled"],
  "cancelled": [],
};

// Mentoring
export const MENTORING_STATUSES = [
  "active",
  "ended",
] as const;
export type MentoringStatus = (typeof MENTORING_STATUSES)[number];

export const MENTORING_STATUS_TRANSITIONS: Record<
  MentoringStatus,
  readonly string[]
> = {
  "active": ["ended"],
  "ended": [],
};

// Surveys
export const SURVEYS_STATUSES = [
  "draft",
  "open",
  "closed",
] as const;
export type SurveysStatus = (typeof SURVEYS_STATUSES)[number];

export const SURVEYS_STATUS_TRANSITIONS: Record<
  SurveysStatus,
  readonly string[]
> = {
  "draft": ["open", "closed"],
  "open": ["draft", "closed"],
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
