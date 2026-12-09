import {
  defineAcademyJob,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const academyEventJobs = [
  defineAcademyJob({
    id: "events.upcoming-event-reminder",
    category: "events",
    task: "events.upcoming-event-reminder",
    description:
      "Send reminders about upcoming academy camps, tournaments and events.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "events.event-participant-reminder",
    category: "events",
    task: "events.event-participant-reminder",
    description:
      "Send event instructions and reminders to registered participants and guardians.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "events.event-calendar-sync",
    category: "events",
    task: "events.event-calendar-sync",
    description:
      "Synchronise academy events with configured external calendars.",
    intervalMs: 15 * MINUTE,
  }),
];
