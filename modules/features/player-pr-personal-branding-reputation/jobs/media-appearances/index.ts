import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const mediaAppearancesJobs = [  definePprJob({
    id: "media-appearances.stale-record-review",
    category: "mediaAppearances",
    task: "media-appearances.stale-record-review",
    description:
      "Open media-appearances records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
