import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const familyTravelJobs = [  defineAccomJob({
    id: "family-travel.stale-record-review",
    category: "familyTravel",
    task: "family-travel.stale-record-review",
    description:
      "Open family-travel records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
