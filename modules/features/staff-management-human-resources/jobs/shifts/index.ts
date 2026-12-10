import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const shiftsJobs = [  defineHrJob({
    id: "shifts.record-count",
    category: "shifts",
    task: "shifts.record-count",
    description:
      "Weekly row count for shifts (capacity review).",
    intervalMs: WEEK,
  }),
];
