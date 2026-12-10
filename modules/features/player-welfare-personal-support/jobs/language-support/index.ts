import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const languageSupportJobs = [  defineWelfJob({
    id: "language-support.stale-record-review",
    category: "languageSupport",
    task: "language-support.stale-record-review",
    description:
      "Open language-support records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
