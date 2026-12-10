/**
 * ai-football-operations-intelligence domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Agents
export const AGENTS_STATUSES = [
  "disabled",
  "enabled",
] as const;
export type AgentsStatus = (typeof AGENTS_STATUSES)[number];

export const AGENTS_STATUS_TRANSITIONS: Record<
  AgentsStatus,
  readonly string[]
> = {
  "disabled": ["enabled"],
  "enabled": ["disabled"],
};

// Briefings
export const BRIEFINGS_STATUSES = [
  "requested",
  "ready",
] as const;
export type BriefingsStatus = (typeof BRIEFINGS_STATUSES)[number];

export const BRIEFINGS_STATUS_TRANSITIONS: Record<
  BriefingsStatus,
  readonly string[]
> = {
  "requested": ["ready"],
  "ready": ["requested"],
};

// Queries
export const QUERIES_STATUSES = [
  "received",
  "answered",
  "refused",
] as const;
export type QueriesStatus = (typeof QUERIES_STATUSES)[number];

export const QUERIES_STATUS_TRANSITIONS: Record<
  QueriesStatus,
  readonly string[]
> = {
  "received": ["answered", "refused"],
  "answered": ["received", "refused"],
  "refused": ["received", "answered"],
};

// Suggestions
export const SUGGESTIONS_STATUSES = [
  "proposed",
  "accepted",
  "rejected",
] as const;
export type SuggestionsStatus = (typeof SUGGESTIONS_STATUSES)[number];

export const SUGGESTIONS_STATUS_TRANSITIONS: Record<
  SuggestionsStatus,
  readonly string[]
> = {
  "proposed": ["accepted", "rejected"],
  "accepted": ["proposed", "rejected"],
  "rejected": [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
