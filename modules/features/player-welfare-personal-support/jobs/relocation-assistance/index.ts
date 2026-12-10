import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const relocationAssistanceJobs = [  defineWelfJob({
    id: "relocation-assistance.stale-record-review",
    category: "relocationAssistance",
    task: "relocation-assistance.stale-record-review",
    description:
      "Open relocation-assistance records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
