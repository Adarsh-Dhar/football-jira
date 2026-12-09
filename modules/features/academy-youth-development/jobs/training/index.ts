import {
  defineAcademyJob,
  DAY,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const trainingJobs = [
  defineAcademyJob({
    id: "training.upcoming-training-reminder",
    category: "training",
    task: "training.upcoming-training-reminder",
    description:
      "Send reminders for upcoming academy training sessions.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "training.training-session-preparation",
    category: "training",
    task: "training.training-session-preparation",
    description:
      "Prepare participant lists, coach assignments and session information.",
    intervalMs: 15 * MINUTE,
  }),

  defineAcademyJob({
    id: "training.training-session-cancellation",
    category: "training",
    task: "training.training-session-cancellation",
    description:
      "Process session cancellations and initiate required operational updates.",
    intervalMs: 5 * MINUTE,
  }),

  defineAcademyJob({
    id: "training.missing-training-plan",
    category: "training",
    task: "training.missing-training-plan",
    description:
      "Identify sessions without an approved training plan.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "training.incomplete-session-review",
    category: "training",
    task: "training.incomplete-session-review",
    description:
      "Identify sessions not marked completed or properly documented.",
    intervalMs: DAY,
  }),
];
