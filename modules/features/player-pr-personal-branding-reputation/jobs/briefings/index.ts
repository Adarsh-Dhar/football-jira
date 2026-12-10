import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const briefingsJobs = [  definePprJob({
    id: "briefings.record-count",
    category: "briefings",
    task: "briefings.record-count",
    description:
      "Weekly row count for briefings (capacity review).",
    intervalMs: WEEK,
  }),
];
