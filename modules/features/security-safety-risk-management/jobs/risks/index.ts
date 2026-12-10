import {
  DAY,
  WEEK,
  defineSecJob,
} from "../job.types.ts";
export const risksJobs = [  defineSecJob({
    id: "risks.stale-record-review",
    category: "risks",
    task: "risks.stale-record-review",
    description:
      "Open risks records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
