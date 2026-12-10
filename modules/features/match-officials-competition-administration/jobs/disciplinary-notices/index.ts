import {
  DAY,
  WEEK,
  defineCompJob,
} from "../job.types.ts";
export const disciplinaryNoticesJobs = [  defineCompJob({
    id: "disciplinary-notices.stale-record-review",
    category: "disciplinaryNotices",
    task: "disciplinary-notices.stale-record-review",
    description:
      "Open disciplinary-notices records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
