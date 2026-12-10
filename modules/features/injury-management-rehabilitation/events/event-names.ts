export const INJURY_EVENT_NAMES = {
  injuries: {
    created: "injury.injury.created",
    updated: "injury.injury.updated",
    statusChanged: "injury.injury.status_changed",
    recovered: "injury.injury.recovered",
  },
  assessments: {
    created: "injury.assessment.created",
    updated: "injury.assessment.updated",
    completed: "injury.assessment.completed",
    cancelled: "injury.assessment.cancelled",
  },
  treatmentPlans: {
    created: "injury.treatment_plan.created",
    updated: "injury.treatment_plan.updated",
    activated: "injury.treatment_plan.activated",
    completed: "injury.treatment_plan.completed",
  },
  rehabPlans: {
    created: "injury.rehab_plan.created",
    updated: "injury.rehab_plan.updated",
    activated: "injury.rehab_plan.activated",
    completed: "injury.rehab_plan.completed",
  },
  rehabSessions: {
    created: "injury.rehab_session.created",
    updated: "injury.rehab_session.updated",
    attended: "injury.rehab_session.attended",
    missed: "injury.rehab_session.missed",
  },
  milestones: {
    created: "injury.milestone.created",
    updated: "injury.milestone.updated",
    achieved: "injury.milestone.achieved",
  },
  trainingRestrictions: {
    created: "injury.training_restriction.created",
    updated: "injury.training_restriction.updated",
    lifted: "injury.training_restriction.lifted",
  },
  availability: {
    created: "injury.availability.created",
    updated: "injury.availability.updated",
    changed: "injury.availability.changed",
    superseded: "injury.availability.superseded",
  },
  returnToTraining: {
    created: "injury.return_to_training.created",
    updated: "injury.return_to_training.updated",
    stageStarted: "injury.return_to_training.stage_started",
    completed: "injury.return_to_training.completed",
  },
  clearances: {
    created: "injury.clearance.created",
    updated: "injury.clearance.updated",
    approved: "injury.clearance.approved",
    rejected: "injury.clearance.rejected",
  },
  staffAssignments: {
    created: "injury.staff_assignment.created",
    updated: "injury.staff_assignment.updated",
    ended: "injury.staff_assignment.ended",
  },
  reports: {
    created: "injury.report.created",
    updated: "injury.report.updated",
    generated: "injury.report.generated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type InjuryEventName =
  DeepValueOf<typeof INJURY_EVENT_NAMES>;
