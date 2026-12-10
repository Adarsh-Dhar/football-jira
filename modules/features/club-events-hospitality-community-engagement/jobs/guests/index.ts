import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const guestsJobs = [  defineCeventJob({
    id: "guests.stale-record-review",
    category: "guests",
    task: "guests.stale-record-review",
    description:
      "Open guests records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
