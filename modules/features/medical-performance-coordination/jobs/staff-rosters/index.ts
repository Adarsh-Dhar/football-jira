import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const staffRosterJobs = [
  defineMedpJob({
    id: "staff-rosters.upcoming-shifts",
    category: "staffRosters",
    task: "staff-rosters.upcoming-shifts",
    description: "Medical staff shifts in the next 7 days.",
    intervalMs: DAY,
  }),

  defineMedpJob({
    id: "staff-rosters.roster-review",
    category: "staffRosters",
    task: "staff-rosters.roster-review",
    description: "Roster entries older than 30 days for review.",
    intervalMs: DAY,
  }),
];
