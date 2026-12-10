import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const transportJobs = [  defineCultureJob({
    id: "transport.record-count",
    category: "transport",
    task: "transport.record-count",
    description:
      "Weekly row count for transport (capacity review).",
    intervalMs: WEEK,
  }),
];
