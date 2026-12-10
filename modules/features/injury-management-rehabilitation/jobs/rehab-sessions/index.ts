import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const rehabSessionJobs = [
  defineInjuryJob({
    id: "rehab-sessions.upcoming-session",
    category: "rehabSessions",
    task: "rehab-sessions.upcoming-session",
    description:
      "Rehab sessions scheduled within the next 24 hours.",
    intervalMs: DAY,
  }),

  defineInjuryJob({
    id: "rehab-sessions.missed-detection",
    category: "rehabSessions",
    task: "rehab-sessions.missed-detection",
    description:
      "Rehab sessions still 'scheduled' whose scheduled_at has passed.",
    intervalMs: DAY,
  }),
];
