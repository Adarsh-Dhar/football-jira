import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const assetLibraryJobs = [  definePprJob({
    id: "asset-library.stale-record-review",
    category: "assetLibrary",
    task: "asset-library.stale-record-review",
    description:
      "Open asset-library records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
