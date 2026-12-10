import {
  DAY,
  WEEK,
  definePprJob,
} from "../job.types.ts";
export const mediaTrainingJobs = [  definePprJob({
    id: "media-training.record-count",
    category: "mediaTraining",
    task: "media-training.record-count",
    description:
      "Weekly row count for media-training (capacity review).",
    intervalMs: WEEK,
  }),
];
