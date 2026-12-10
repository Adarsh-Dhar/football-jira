/**
 * Shared domain types for the dependency engine. Status
 * unions mirror the CHECK constraints in the dep_* migrations
 * and are the single source of truth for state machines
 * enforced in the service layer.
 */

export const EVENT_TYPE_STATUSES = [
  "active",
  "retired",
] as const;
export type EventTypeStatus = (typeof EVENT_TYPE_STATUSES)[number];

export const DEPENDENCY_RULE_STATUSES = [
  "draft",
  "active",
  "retired",
] as const;
export type DependencyRuleStatus =
  (typeof DEPENDENCY_RULE_STATUSES)[number];

export const DEPENDENCY_STATUSES = [
  "waiting",
  "satisfied",
  "blocked",
] as const;
export type DependencyStatus = (typeof DEPENDENCY_STATUSES)[number];

export const OCCURRENCE_STATUSES = [
  "received",
  "dispatched",
  "failed",
] as const;
export type OccurrenceStatus = (typeof OCCURRENCE_STATUSES)[number];
