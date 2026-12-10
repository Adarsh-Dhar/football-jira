/**
 * media-marketing-club-communications domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Approvals
export const APPROVALS_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;
export type ApprovalsStatus = (typeof APPROVALS_STATUSES)[number];

export const APPROVALS_STATUS_TRANSITIONS: Record<
  ApprovalsStatus,
  readonly string[]
> = {
  "pending": ["approved", "rejected"],
  "approved": ["pending", "rejected"],
  "rejected": [],
};

// CalendarEntries
export const CALENDAR_ENTRIES_STATUSES = [
  "planned",
  "done",
  "cancelled",
] as const;
export type CalendarEntriesStatus = (typeof CALENDAR_ENTRIES_STATUSES)[number];

export const CALENDAR_ENTRIES_STATUS_TRANSITIONS: Record<
  CalendarEntriesStatus,
  readonly string[]
> = {
  "planned": ["done", "cancelled"],
  "done": [],
  "cancelled": [],
};

// Campaigns
export const CAMPAIGNS_STATUSES = [
  "draft",
  "approved",
  "active",
  "ended",
] as const;
export type CampaignsStatus = (typeof CAMPAIGNS_STATUSES)[number];

export const CAMPAIGNS_STATUS_TRANSITIONS: Record<
  CampaignsStatus,
  readonly string[]
> = {
  "draft": ["approved", "active", "ended"],
  "approved": ["draft", "active", "ended"],
  "active": ["draft", "approved", "ended"],
  "ended": [],
};

// ContentItems
export const CONTENT_ITEMS_STATUSES = [
  "draft",
  "approved",
  "published",
] as const;
export type ContentItemsStatus = (typeof CONTENT_ITEMS_STATUSES)[number];

export const CONTENT_ITEMS_STATUS_TRANSITIONS: Record<
  ContentItemsStatus,
  readonly string[]
> = {
  "draft": ["approved", "published"],
  "approved": ["draft", "published"],
  "published": ["draft", "approved"],
};

// CrisisCases
export const CRISIS_CASES_STATUSES = [
  "open",
  "contained",
  "closed",
] as const;
export type CrisisCasesStatus = (typeof CRISIS_CASES_STATUSES)[number];

export const CRISIS_CASES_STATUS_TRANSITIONS: Record<
  CrisisCasesStatus,
  readonly string[]
> = {
  "open": ["contained", "closed"],
  "contained": ["open", "closed"],
  "closed": [],
};

// Interviews
export const INTERVIEWS_STATUSES = [
  "requested",
  "confirmed",
  "completed",
] as const;
export type InterviewsStatus = (typeof INTERVIEWS_STATUSES)[number];

export const INTERVIEWS_STATUS_TRANSITIONS: Record<
  InterviewsStatus,
  readonly string[]
> = {
  "requested": ["confirmed", "completed"],
  "confirmed": ["requested", "completed"],
  "completed": [],
};

// PerformanceReports
export const PERFORMANCE_REPORTS_STATUSES = [
  "requested",
  "ready",
] as const;
export type PerformanceReportsStatus = (typeof PERFORMANCE_REPORTS_STATUSES)[number];

export const PERFORMANCE_REPORTS_STATUS_TRANSITIONS: Record<
  PerformanceReportsStatus,
  readonly string[]
> = {
  "requested": ["ready"],
  "ready": ["requested"],
};

// ProductionRequests
export const PRODUCTION_REQUESTS_STATUSES = [
  "requested",
  "assigned",
  "delivered",
] as const;
export type ProductionRequestsStatus = (typeof PRODUCTION_REQUESTS_STATUSES)[number];

export const PRODUCTION_REQUESTS_STATUS_TRANSITIONS: Record<
  ProductionRequestsStatus,
  readonly string[]
> = {
  "requested": ["assigned", "delivered"],
  "assigned": ["requested", "delivered"],
  "delivered": ["requested", "assigned"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
