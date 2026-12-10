import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const registrationsJobs = [  defineCeventJob({
    id: "registrations.stale-record-review",
    category: "registrations",
    task: "registrations.stale-record-review",
    description:
      "Open registrations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
