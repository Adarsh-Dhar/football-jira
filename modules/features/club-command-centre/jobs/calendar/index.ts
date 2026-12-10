import {
  defineCommandCentreJob,
  HOUR,
  DAY,
} from "../job.types.ts";

export const calendarJobs = [
  defineCommandCentreJob({
    id: "calendar.upcoming-event-reminder",
    category: "calendar",
    task: "calendar.upcoming-event-reminder",
    description:
      "Find scheduled calendar events starting within the next 24 hours.",
    intervalMs: HOUR,
  }),

  defineCommandCentreJob({
    id: "calendar.stale-event-review",
    category: "calendar",
    task: "calendar.stale-event-review",
    description:
      "Identify scheduled events whose window has passed and still need completing or cancelling.",
    intervalMs: DAY,
  }),
];
