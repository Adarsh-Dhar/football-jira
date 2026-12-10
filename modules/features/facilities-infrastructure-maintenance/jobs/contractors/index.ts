import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const contractorsJobs = [  defineFacJob({
    id: "contractors.stale-record-review",
    category: "contractors",
    task: "contractors.stale-record-review",
    description:
      "Open contractors records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
