/**
 * club-knowledge-standard-operating-procedures domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Checklists
export const CHECKLISTS_STATUSES = [
  "draft",
  "active",
  "retired",
] as const;
export type ChecklistsStatus = (typeof CHECKLISTS_STATUSES)[number];

export const CHECKLISTS_STATUS_TRANSITIONS: Record<
  ChecklistsStatus,
  readonly string[]
> = {
  "draft": ["active", "retired"],
  "active": ["draft", "retired"],
  "retired": ["draft", "active"],
};

// Documents
export const DOCUMENTS_STATUSES = [
  "draft",
  "in_review",
  "published",
  "retired",
] as const;
export type DocumentsStatus = (typeof DOCUMENTS_STATUSES)[number];

export const DOCUMENTS_STATUS_TRANSITIONS: Record<
  DocumentsStatus,
  readonly string[]
> = {
  "draft": ["in_review", "published", "retired"],
  "in_review": ["draft", "published", "retired"],
  "published": ["draft", "in_review", "retired"],
  "retired": ["draft", "in_review", "published"],
};

// Procedures
export const PROCEDURES_STATUSES = [
  "draft",
  "active",
  "retired",
] as const;
export type ProceduresStatus = (typeof PROCEDURES_STATUSES)[number];

export const PROCEDURES_STATUS_TRANSITIONS: Record<
  ProceduresStatus,
  readonly string[]
> = {
  "draft": ["active", "retired"],
  "active": ["draft", "retired"],
  "retired": ["draft", "active"],
};

// Templates
export const TEMPLATES_STATUSES = [
  "draft",
  "active",
  "retired",
] as const;
export type TemplatesStatus = (typeof TEMPLATES_STATUSES)[number];

export const TEMPLATES_STATUS_TRANSITIONS: Record<
  TemplatesStatus,
  readonly string[]
> = {
  "draft": ["active", "retired"],
  "active": ["draft", "retired"],
  "retired": ["draft", "active"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
