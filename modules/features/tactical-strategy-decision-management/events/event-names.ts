export const TACT_EVENT_NAMES = {
  gamePlans: {
    created: "tact.game_plan.created",
    updated: "tact.game_plan.updated",
    approved: "tact.game_plan.approved",
    rejected: "tact.game_plan.rejected",
    archived: "tact.game_plan.archived",
  },
  formations: {
    created: "tact.formation.created",
    updated: "tact.formation.updated",
    retired: "tact.formation.retired",
    reactivated: "tact.formation.reactivated",
  },
  setPieces: {
    created: "tact.set_piece.created",
    updated: "tact.set_piece.updated",
  },
  oppositionAnalyses: {
    created: "tact.opposition_analysis.created",
    updated: "tact.opposition_analysis.updated",
  },
  playerRoles: {
    created: "tact.player_role.created",
    updated: "tact.player_role.updated",
  },
  lineups: {
    created: "tact.lineup.created",
    updated: "tact.lineup.updated",
    confirmed: "tact.lineup.confirmed",
    rejected: "tact.lineup.rejected",
  },
  videoSessions: {
    created: "tact.video_session.created",
    updated: "tact.video_session.updated",
    held: "tact.video_session.held",
    reopened: "tact.video_session.reopened",
  },
  decisions: {
    created: "tact.decision.created",
    updated: "tact.decision.updated",
    approved: "tact.decision.approved",
    rejected: "tact.decision.rejected",
    superseded: "tact.decision.superseded",
  },
  decisionOptions: {
    created: "tact.decision_option.created",
    updated: "tact.decision_option.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type TactEventName =
  DeepValueOf<typeof TACT_EVENT_NAMES>;
