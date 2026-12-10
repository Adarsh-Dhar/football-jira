import {
  DAY,
  WEEK,
  defineSeasonJob,
} from "../job.types.ts";
export const squadPlansJobs = [  defineSeasonJob({
    id: "squad-plans.stale-record-review",
    category: "squadPlans",
    task: "squad-plans.stale-record-review",
    description:
      "Open squad-plans records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
