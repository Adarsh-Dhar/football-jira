import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const matchOfficialsJobs = [  defineCompJob({
    id: "match-officials.record-count",
    category: "matchOfficials",
    task: "match-officials.record-count",
    description:
      "Weekly row count for match-officials (capacity review).",
    intervalMs: WEEK,
  }),
];
