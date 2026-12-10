import {
  DAY,
  WEEK,
  defineMediaJob,
} from "../job.types.ts";
export const accreditationsJobs = [  defineMediaJob({
    id: "accreditations.stale-record-review",
    category: "accreditations",
    task: "accreditations.stale-record-review",
    description:
      "Open accreditations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
