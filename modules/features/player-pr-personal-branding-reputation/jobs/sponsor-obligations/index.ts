import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const sponsorObligationsJobs = [  definePprJob({
    id: "sponsor-obligations.stale-record-review",
    category: "sponsorObligations",
    task: "sponsor-obligations.stale-record-review",
    description:
      "Open sponsor-obligations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
