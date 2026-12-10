import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const brandProfilesJobs = [  definePprJob({
    id: "brand-profiles.stale-record-review",
    category: "brandProfiles",
    task: "brand-profiles.stale-record-review",
    description:
      "Open brand-profiles records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
