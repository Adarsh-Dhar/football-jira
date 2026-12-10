import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const facilitiesJobs = [  defineFacJob({
    id: "facilities.stale-record-review",
    category: "facilities",
    task: "facilities.stale-record-review",
    description:
      "Open facilities records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
