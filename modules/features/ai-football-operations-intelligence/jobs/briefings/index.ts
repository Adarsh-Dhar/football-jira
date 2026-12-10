import {
  DAY,
  WEEK,
  defineAiopsJob,
} from "../job.types.ts";
export const briefingsJobs = [  defineAiopsJob({
    id: "briefings.stale-record-review",
    category: "briefings",
    task: "briefings.stale-record-review",
    description:
      "Open briefings records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
