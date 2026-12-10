import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const disruptionsJobs = [  defineLogiJob({
    id: "disruptions.stale-record-review",
    category: "disruptions",
    task: "disruptions.stale-record-review",
    description:
      "Open disruptions records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
