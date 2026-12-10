import {
  DAY,
  WEEK,
  defineMdayJob,
} from "../job.types.ts";
export const emergencyProceduresJobs = [  defineMdayJob({
    id: "emergency-procedures.stale-record-review",
    category: "emergencyProcedures",
    task: "emergency-procedures.stale-record-review",
    description:
      "Open emergency-procedures records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
