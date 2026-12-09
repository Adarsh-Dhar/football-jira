import {
  defineAcademyJob,
  DAY,
  MINUTE,
} from "../job.types.ts";

export const notificationJobs = [
  defineAcademyJob({
    id: "notifications.notification-dispatch",
    category: "notifications",
    task: "notifications.notification-dispatch",
    description:
      "Process queued notifications through configured delivery providers.",
    intervalMs: 15 * 1_000,
    timeoutMs: 60_000,
  }),

  defineAcademyJob({
    id: "notifications.notification-retry",
    category: "notifications",
    task: "notifications.notification-retry",
    description:
      "Retry eligible failed notifications using controlled retry policies.",
    intervalMs: MINUTE,
    timeoutMs: 60_000,
  }),

  defineAcademyJob({
    id: "notifications.notification-digest",
    category: "notifications",
    task: "notifications.notification-digest",
    description:
      "Prepare and send daily or weekly summaries of non-urgent notifications.",
    intervalMs: DAY,
  }),
];
