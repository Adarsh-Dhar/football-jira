import {
  DAY,
  WEEK,
  defineAiopsJob,
} from "../job.types.ts";
export const suggestionsJobs = [  defineAiopsJob({
    id: "suggestions.stale-record-review",
    category: "suggestions",
    task: "suggestions.stale-record-review",
    description:
      "Open suggestions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
