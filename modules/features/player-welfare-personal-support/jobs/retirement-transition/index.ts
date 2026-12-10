import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const retirementTransitionJobs = [  defineWelfJob({
    id: "retirement-transition.stale-record-review",
    category: "retirementTransition",
    task: "retirement-transition.stale-record-review",
    description:
      "Open retirement-transition records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
