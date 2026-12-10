import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const brandPartnershipsJobs = [  definePprJob({
    id: "brand-partnerships.stale-record-review",
    category: "brandPartnerships",
    task: "brand-partnerships.stale-record-review",
    description:
      "Open brand-partnerships records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
