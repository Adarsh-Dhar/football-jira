/**
 * Shared domain types for department-management services
 * and repositories.
 */

/** Standard paginated list envelope returned by services. */
export interface PagedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

/** Actor + club context every mutating service call needs. */
export interface ServiceContext {
  clubId: string;
  actorId?: string;
  correlationId?: string;
}

export const DEPARTMENT_STATUSES = [
  "active",
  "archived",
] as const;
export type DepartmentStatus =
  (typeof DEPARTMENT_STATUSES)[number];

export const MEMBER_STATUSES = ["active", "ended"] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const OBJECTIVE_STATUSES = [
  "open",
  "in_progress",
  "achieved",
  "dropped",
] as const;
export type ObjectiveStatus =
  (typeof OBJECTIVE_STATUSES)[number];

export const CROSS_DEPARTMENT_REQUEST_STATUSES = [
  "open",
  "accepted",
  "completed",
  "declined",
] as const;
export type CrossDepartmentRequestStatus =
  (typeof CROSS_DEPARTMENT_REQUEST_STATUSES)[number];
