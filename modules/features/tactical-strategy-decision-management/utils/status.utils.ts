/**
 * Tactical domain state machines. Every enum mirrors the
 * CHECK constraints in migrations 001-009.
 */

// Game plans
export const GAME_PLAN_STATUSES = [
  "draft",
  "approved",
  "archived",
] as const;

export type GamePlanStatus = (typeof GAME_PLAN_STATUSES)[number];

export const GAME_PLAN_STATUS_TRANSITIONS: Record<
  GamePlanStatus,
  readonly GamePlanStatus[]
> = {
  draft: ["approved", "archived"],
  approved: ["archived", "draft"],
  archived: [],
};

// Formation library
export const FORMATION_STATUSES = ["active", "retired"] as const;
export type FormationStatus = (typeof FORMATION_STATUSES)[number];

export const FORMATION_STATUS_TRANSITIONS: Record<
  FormationStatus,
  readonly FormationStatus[]
> = {
  active: ["retired"],
  retired: ["active"],
};

// Lineups (restricted until announced)
export const LINEUP_STATUSES = ["draft", "confirmed"] as const;
export type LineupStatus = (typeof LINEUP_STATUSES)[number];

export const LINEUP_STATUS_TRANSITIONS: Record<
  LineupStatus,
  readonly LineupStatus[]
> = {
  draft: ["confirmed"],
  confirmed: ["draft"],
};

// Video analysis sessions
export const VIDEO_SESSION_STATUSES = ["planned", "held"] as const;
export type VideoSessionStatus = (typeof VIDEO_SESSION_STATUSES)[number];

export const VIDEO_SESSION_STATUS_TRANSITIONS: Record<
  VideoSessionStatus,
  readonly VideoSessionStatus[]
> = {
  planned: ["held"],
  held: ["planned"],
};

// Decision management
export const DECISION_STATUSES = [
  "proposed",
  "approved",
  "rejected",
  "superseded",
] as const;
export type DecisionStatus = (typeof DECISION_STATUSES)[number];

export const DECISION_STATUS_TRANSITIONS: Record<
  DecisionStatus,
  readonly DecisionStatus[]
> = {
  proposed: ["approved", "rejected"],
  approved: ["superseded"],
  rejected: [],
  superseded: [],
};

/** Decision statuses after which the record is immutable. */
export const DECISION_FINAL_STATUSES: readonly DecisionStatus[] = [
  "approved",
  "rejected",
  "superseded",
];

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
