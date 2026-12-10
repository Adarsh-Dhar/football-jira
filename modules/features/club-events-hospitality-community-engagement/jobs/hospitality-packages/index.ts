import {
  DAY,
  WEEK,
  defineCeventJob,
} from "../job.types.ts";
export const hospitalityPackagesJobs = [  defineCeventJob({
    id: "hospitality-packages.stale-record-review",
    category: "hospitalityPackages",
    task: "hospitality-packages.stale-record-review",
    description:
      "Open hospitality-packages records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
