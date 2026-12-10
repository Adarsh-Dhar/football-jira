import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const imageRightsConsentsJobs = [  definePprJob({
    id: "image-rights-consents.stale-record-review",
    category: "imageRightsConsents",
    task: "image-rights-consents.stale-record-review",
    description:
      "Open image-rights-consents records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
