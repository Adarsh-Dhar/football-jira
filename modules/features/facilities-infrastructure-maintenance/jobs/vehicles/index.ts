import {
  DAY,
  WEEK,
  defineFacJob,
} from "../job.types.ts";
export const vehiclesJobs = [  defineFacJob({
    id: "vehicles.stale-record-review",
    category: "vehicles",
    task: "vehicles.stale-record-review",
    description:
      "Open vehicles records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
