import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const profilesJobs = [  defineWelfJob({
    id: "profiles.stale-record-review",
    category: "profiles",
    task: "profiles.stale-record-review",
    description:
      "Open profiles records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
