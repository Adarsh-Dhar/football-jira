import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const traditionsJobs = [  defineCultureJob({
    id: "traditions.record-count",
    category: "traditions",
    task: "traditions.record-count",
    description:
      "Weekly row count for traditions (capacity review).",
    intervalMs: WEEK,
  }),
];
