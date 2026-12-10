import type {
  DependencyRuleStatus,
  DependencyStatus,
  EventTypeStatus,
  OccurrenceStatus,
} from "../types/index.ts";

/**
 * Allowed status transitions per aggregate. `null` target means
 * the status may not be changed through the update endpoint -
 * transitions happen via dedicated operations (resolve,
 * dispatch, retry) that emit their own domain events.
 */

const EVENT_TYPE_TRANSITIONS: Record<
  EventTypeStatus,
  readonly EventTypeStatus[]
> = {
  active: ["retired"],
  retired: ["active"],
};

const RULE_TRANSITIONS: Record<
  DependencyRuleStatus,
  readonly DependencyRuleStatus[]
> = {
  draft: ["active", "retired"],
  active: ["draft", "retired"],
  retired: [],
};

export function canTransitionEventType(
  from: EventTypeStatus,
  to: EventTypeStatus,
): boolean {
  return EVENT_TYPE_TRANSITIONS[from].includes(to);
}

export function canTransitionDependencyRule(
  from: DependencyRuleStatus,
  to: DependencyRuleStatus,
): boolean {
  return RULE_TRANSITIONS[from].includes(to);
}

/** waiting -> satisfied|blocked; blocked -> satisfied|waiting. */
export function canResolveDependency(
  from: DependencyStatus,
): boolean {
  return from === "waiting" || from === "blocked";
}

export function canReopenDependency(
  from: DependencyStatus,
): boolean {
  return from === "blocked";
}

/** received -> dispatched|failed; failed -> received (retry). */
export function canDispatchOccurrence(
  from: OccurrenceStatus,
): boolean {
  return from === "received";
}

export function canRetryOccurrence(
  from: OccurrenceStatus,
): boolean {
  return from === "failed";
}
