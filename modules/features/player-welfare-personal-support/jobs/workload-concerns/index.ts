import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const workloadConcernsJobs = [  defineWelfJob({
    id: "workload-concerns.stale-record-review",
    category: "workloadConcerns",
    task: "workload-concerns.stale-record-review",
    description:
      "Open workload-concerns records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
