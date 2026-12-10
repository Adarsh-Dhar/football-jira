import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const scoutingReportsJobs = [  defineRecruitJob({
    id: "scouting-reports.stale-record-review",
    category: "scoutingReports",
    task: "scouting-reports.stale-record-review",
    description:
      "Open scouting-reports records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
