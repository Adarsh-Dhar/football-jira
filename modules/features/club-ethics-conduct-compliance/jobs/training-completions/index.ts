import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const trainingCompletionsJobs = [  defineEthicsJob({
    id: "training-completions.record-count",
    category: "trainingCompletions",
    task: "training-completions.record-count",
    description:
      "Weekly row count for training-completions (capacity review).",
    intervalMs: WEEK,
  }),
];
