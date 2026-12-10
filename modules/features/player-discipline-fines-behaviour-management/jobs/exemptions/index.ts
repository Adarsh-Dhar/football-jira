import {
  DAY,
  WEEK,
  defineDiscJob,
} from "../job.types.ts";
export const exemptionsJobs = [  defineDiscJob({
    id: "exemptions.stale-record-review",
    category: "exemptions",
    task: "exemptions.stale-record-review",
    description:
      "Open exemptions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
