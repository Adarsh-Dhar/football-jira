import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const familySupportJobs = [  defineWelfJob({
    id: "family-support.stale-record-review",
    category: "familySupport",
    task: "family-support.stale-record-review",
    description:
      "Open family-support records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
