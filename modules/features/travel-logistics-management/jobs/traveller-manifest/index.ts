import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const travellerManifestJobs = [  defineLogiJob({
    id: "traveller-manifest.stale-record-review",
    category: "travellerManifest",
    task: "traveller-manifest.stale-record-review",
    description:
      "Open traveller-manifest records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
