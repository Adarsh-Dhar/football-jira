/**
 * Shared domain types for the change-impact-engine module.
 */

export type ChangeEventStatus =
  | "detected"
  | "analysed"
  | "actioned"
  | "closed";

export type AssessmentStatus = "draft" | "complete";

export type AffectedModuleStatus =
  | "pending"
  | "acknowledged"
  | "resolved";

export type ActionPlanStatus =
  | "open"
  | "in_progress"
  | "waiting"
  | "done"
  | "cancelled";

export type RuleStatus = "active" | "disabled";

export type WorkflowTemplateStatus =
  | "draft"
  | "active"
  | "retired";

export type WorkflowRunStatus =
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

/**
 * A single step inside a workflow template's `steps` jsonb.
 * Steps are ordered; `order` defaults to array position.
 */
export interface WorkflowStep {
  key: string;
  title: string;
  order?: number;
  moduleKey?: string;
  action?: string;
  description?: string;
}

/** Rule `condition`/`actions` payloads are free-form jsonb. */
export type RuleCondition = Record<string, unknown>;
export type RuleActions = Record<string, unknown>;

export interface ListQuery {
  page?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
}

export function paged<T>(
  rows: T[],
  total: number,
  page: number,
  limit: number,
): PagedResult<T> {
  return { data: rows, meta: { total, page, limit } };
}
