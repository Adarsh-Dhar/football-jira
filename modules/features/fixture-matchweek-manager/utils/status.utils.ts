/**
 * Fixture lifecycle state machine.
 *
 *   scheduled -> postponed | played | cancelled
 *   postponed -> scheduled (reinstated) | cancelled
 *   played / cancelled are terminal.
 */
export const FIXTURE_STATUSES = [
  "scheduled",
  "postponed",
  "played",
  "cancelled",
] as const;

export type FixtureStatus = (typeof FIXTURE_STATUSES)[number];

export const FIXTURE_STATUS_TRANSITIONS: Record<
  FixtureStatus,
  readonly FixtureStatus[]
> = {
  scheduled: ["postponed", "played", "cancelled"],
  postponed: ["scheduled", "cancelled"],
  played: [],
  cancelled: [],
};

export function canTransitionFixture(
  from: string,
  to: string,
): boolean {
  const allowed = FIXTURE_STATUS_TRANSITIONS[from as FixtureStatus];
  return allowed !== undefined && allowed.includes(to as FixtureStatus);
}

export const COMPETITION_STATUSES = ["active", "completed"] as const;
export const COMPETITION_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["completed"],
  completed: [],
};

export const MATCHWEEK_STATUSES = [
  "planning",
  "active",
  "completed",
] as const;

export const MATCHWEEK_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  planning: ["active", "completed"],
  active: ["completed"],
  completed: [],
};

export const MATCHWEEK_TASK_STATUSES = [
  "open",
  "done",
  "blocked",
] as const;

export const MATCHWEEK_TASK_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  open: ["done", "blocked"],
  blocked: ["open", "done"],
  done: ["open"],
};

export const KICKOFF_CHANGE_STATUSES = [
  "proposed",
  "confirmed",
  "rejected",
] as const;

// Departments that must attest readiness for a matchweek before
// it can be considered operationally signed off.
export const MATCHWEEK_SIGNOFF_DEPARTMENTS = [
  "medical",
  "tactical",
  "travel",
  "security",
  "operations",
] as const;

export const MATCHWEEK_SIGNOFF_STATUSES = [
  "pending",
  "signed",
  "declined",
] as const;

export const MATCHDAY_SQUAD_STATUSES = [
  "selected",
  "bench",
  "excluded",
] as const;

export const MATCHDAY_SQUAD_APPROVAL_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;

export const MATCH_REPORT_STATUSES = ["draft", "final"] as const;
export const MATCH_REPORT_STATUS_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  draft: ["final"],
  final: [],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
