import {
  defineCommandCentreJob,
  HOUR,
  DAY,
} from "../job.types.ts";

export const notificationJobs = [
  defineCommandCentreJob({
    id: "notifications.unread-digest",
    category: "notifications",
    task: "notifications.unread-digest",
    description:
      "Summarise unread notification counts per club for digest reporting.",
    intervalMs: HOUR,
  }),

  defineCommandCentreJob({
    id: "notifications.dismissed-cleanup",
    category: "notifications",
    task: "notifications.dismissed-cleanup",
    description:
      "Remove dismissed notifications older than the retention window.",
    intervalMs: DAY,
  }),
];
