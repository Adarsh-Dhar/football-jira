import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const housingSupportJobs = [  defineAccomJob({
    id: "housing-support.stale-record-review",
    category: "housingSupport",
    task: "housing-support.stale-record-review",
    description:
      "Open housing-support records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
