import {
  DAY,
  defineSquadJob,
} from "../job.types.ts";

export const calendarJobs = [
  defineSquadJob({
    id: "calendars.upcoming-week",
    category: "calendars",
    task: "calendars.upcoming-week",
    description:
      "Personal schedule entries starting within the next 7 days.",
    intervalMs: DAY,
  }),

  defineSquadJob({
    id: "calendars.inactive-player",
    category: "calendars",
    task: "calendars.inactive-player",
    description:
      "Calendar entries belonging to inactive or departed players.",
    intervalMs: DAY,
  }),
];
