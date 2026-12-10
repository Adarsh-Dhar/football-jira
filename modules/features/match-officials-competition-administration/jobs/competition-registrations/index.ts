import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const competitionRegistrationsJobs = [  defineCompJob({
    id: "competition-registrations.stale-record-review",
    category: "competitionRegistrations",
    task: "competition-registrations.stale-record-review",
    description:
      "Open competition-registrations records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
