import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const competitionRulesJobs = [  defineCompJob({
    id: "competition-rules.stale-record-review",
    category: "competitionRules",
    task: "competition-rules.stale-record-review",
    description:
      "Open competition-rules records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
