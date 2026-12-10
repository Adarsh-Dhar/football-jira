export const PERF_EVENT_NAMES = {
  gpsImports: {
    created: "perf.gps_import.created",
    updated: "perf.gps_import.updated",
    processed: "perf.gps_import.processed",
    failed: "perf.gps_import.failed",
  },
  trainingLoads: {
    created: "perf.training_load.created",
    updated: "perf.training_load.updated",
  },
  workloadAlerts: {
    created: "perf.workload_alert.created",
    updated: "perf.workload_alert.updated",
    acknowledged: "perf.workload_alert.acknowledged",
    resolved: "perf.workload_alert.resolved",
  },
  fitnessTests: {
    created: "perf.fitness_test.created",
    updated: "perf.fitness_test.updated",
    completed: "perf.fitness_test.completed",
    cancelled: "perf.fitness_test.cancelled",
  },
  fitnessResults: {
    created: "perf.fitness_result.created",
    updated: "perf.fitness_result.updated",
  },
  programmes: {
    created: "perf.programme.created",
    updated: "perf.programme.updated",
    activated: "perf.programme.activated",
    completed: "perf.programme.completed",
  },
  objectives: {
    created: "perf.objective.created",
    updated: "perf.objective.updated",
    achieved: "perf.objective.achieved",
    dropped: "perf.objective.dropped",
  },
  reviewMeetings: {
    created: "perf.review_meeting.created",
    updated: "perf.review_meeting.updated",
    held: "perf.review_meeting.held",
  },
  recoveryActivities: {
    created: "perf.recovery_activity.created",
    updated: "perf.recovery_activity.updated",
    done: "perf.recovery_activity.done",
    skipped: "perf.recovery_activity.skipped",
  },
  matchSummaries: {
    created: "perf.match_summary.created",
    updated: "perf.match_summary.updated",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type PerfEventName =
  DeepValueOf<typeof PERF_EVENT_NAMES>;
