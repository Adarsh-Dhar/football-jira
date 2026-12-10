import {
  DAY,
  defineCoachJob,
  HOUR,
} from "../job.types.ts";

export const sessionJobs = [
  defineCoachJob({
    id: "sessions.upcoming-session-reminder",
    category: "sessions",
    task: "sessions.upcoming-session-reminder",
    description:
      "Identify planned sessions scheduled in the next 48 hours.",
    intervalMs: HOUR,
  }),

  defineCoachJob({
    id: "sessions.unclosed-session-review",
    category: "sessions",
    task: "sessions.unclosed-session-review",
    description:
      "Flag planned sessions whose date passed without completion.",
    intervalMs: DAY,
  }),
];
