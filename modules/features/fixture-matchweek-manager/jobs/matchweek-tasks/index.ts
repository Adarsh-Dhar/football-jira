import {
  DAY,
  defineFixtureJob,
  HOUR,
} from "../job.types.ts";

export const matchweekTaskJobs = [
  defineFixtureJob({
    id: "matchweek-tasks.due-soon",
    category: "matchweekTasks",
    task: "matchweek-tasks.due-soon",
    description:
      "Matchweek tasks due within the next 24 hours.",
    intervalMs: HOUR,
  }),

  defineFixtureJob({
    id: "matchweek-tasks.overdue",
    category: "matchweekTasks",
    task: "matchweek-tasks.overdue",
    description:
      "Open matchweek tasks past their due date.",
    intervalMs: DAY,
  }),
];
