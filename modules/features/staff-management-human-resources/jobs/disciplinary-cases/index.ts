import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const disciplinaryCasesJobs = [  defineHrJob({
    id: "disciplinary-cases.stale-record-review",
    category: "disciplinaryCases",
    task: "disciplinary-cases.stale-record-review",
    description:
      "Open disciplinary-cases records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
