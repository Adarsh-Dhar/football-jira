import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const itinerariesJobs = [  defineLogiJob({
    id: "itineraries.stale-record-review",
    category: "itineraries",
    task: "itineraries.stale-record-review",
    description:
      "Open itineraries records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
