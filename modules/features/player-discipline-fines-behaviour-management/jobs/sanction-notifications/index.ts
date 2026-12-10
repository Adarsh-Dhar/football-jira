import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const sanctionNotificationsJobs = [  defineDiscJob({
    id: "sanction-notifications.record-count",
    category: "sanctionNotifications",
    task: "sanction-notifications.record-count",
    description:
      "Weekly row count for sanction-notifications (capacity review).",
    intervalMs: WEEK,
  }),
];
