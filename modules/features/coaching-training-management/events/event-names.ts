/**
 * Stable event names emitted by the coaching-training
 * management module via the transactional outbox. Names are a
 * cross-module contract - never rename an existing value.
 */
export const COACH_EVENT_NAMES = {
  sessions: {
    created: "coach.session.created",
    updated: "coach.session.updated",
    rescheduled: "coach.session.rescheduled",
    cancelled: "coach.session.cancelled",
    reinstated: "coach.session.reinstated",
    completed: "coach.session.completed",
  },
  sessionPlans: {
    created: "coach.session_plan.created",
    updated: "coach.session_plan.updated",
    approved: "coach.session_plan.approved",
    rejected: "coach.session_plan.rejected",
  },
  drills: {
    created: "coach.drill.created",
    updated: "coach.drill.updated",
    retired: "coach.drill.retired",
    reactivated: "coach.drill.reactivated",
  },
  attendance: {
    recorded: "coach.attendance.recorded",
    updated: "coach.attendance.updated",
    statusChanged: "coach.attendance.status_changed",
  },
  trainingGroups: {
    created: "coach.training_group.created",
    updated: "coach.training_group.updated",
    archived: "coach.training_group.archived",
    reactivated: "coach.training_group.reactivated",
  },
  coachAssignments: {
    assigned: "coach.coach_assignment.assigned",
    updated: "coach.coach_assignment.updated",
    confirmed: "coach.coach_assignment.confirmed",
    declined: "coach.coach_assignment.declined",
    reassigned: "coach.coach_assignment.reassigned",
  },
  developmentObjectives: {
    created: "coach.development_objective.created",
    updated: "coach.development_objective.updated",
    achieved: "coach.development_objective.achieved",
    dropped: "coach.development_objective.dropped",
  },
  trainingProgrammes: {
    created: "coach.training_programme.created",
    updated: "coach.training_programme.updated",
    activated: "coach.training_programme.activated",
    completed: "coach.training_programme.completed",
  },
  /**
   * Internal review signals raised by foreign-event consumers
   * (fixture schedule changes, player availability). Not part
   * of any aggregate lifecycle.
   */
  system: {
    trainingReviewRequested: "coach.training.review_requested",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type CoachEventName =
  DeepValueOf<typeof COACH_EVENT_NAMES>;

/**
 * Foreign event names this module reacts to. Defined
 * defensively: producer modules may not be built yet, so
 * consumers treat payloads as untrusted and no-op on
 * unrecognised shapes.
 */
export const COACH_FOREIGN_EVENT_NAMES = {
  fixtureRescheduled: "fixt.fixture.rescheduled",
  fixtureKickoffChanged: "fixt.fixture.kickoff_changed",
  fixturePostponed: "fixt.fixture.postponed",
  playerAvailabilityChanged: "academy.player.availability_changed",
  playerInjured: "academy.player.injured",
  playerRecovered: "academy.player.recovered",
} as const;

export type CoachForeignEventName =
  (typeof COACH_FOREIGN_EVENT_NAMES)[keyof typeof COACH_FOREIGN_EVENT_NAMES];
