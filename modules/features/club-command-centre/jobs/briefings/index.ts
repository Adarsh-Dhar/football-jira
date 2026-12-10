import {
  defineCommandCentreJob,
  DAY,
} from "../job.types.ts";

export const briefingJobs = [
  defineCommandCentreJob({
    id: "briefings.upcoming-briefing-reminder",
    category: "briefings",
    task: "briefings.upcoming-briefing-reminder",
    description:
      "Find published briefings dated today or tomorrow so managers can prepare distribution.",
    intervalMs: DAY,
  }),

  defineCommandCentreJob({
    id: "briefings.stale-draft-review",
    category: "briefings",
    task: "briefings.stale-draft-review",
    description:
      "Identify draft briefings older than seven days that may need publishing or archiving.",
    intervalMs: DAY,
  }),
];
