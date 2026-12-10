import {
  DAY,
  WEEK,
  defineRecruitJob,
} from "../job.types.ts";
export const scoutingAssignmentsJobs = [  defineRecruitJob({
    id: "scouting-assignments.stale-record-review",
    category: "scoutingAssignments",
    task: "scouting-assignments.stale-record-review",
    description:
      "Open scouting-assignments records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
