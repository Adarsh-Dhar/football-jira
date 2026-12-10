import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const visaApplicationsJobs = [  defineAccomJob({
    id: "visa-applications.stale-record-review",
    category: "visaApplications",
    task: "visa-applications.stale-record-review",
    description:
      "Open visa-applications records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
