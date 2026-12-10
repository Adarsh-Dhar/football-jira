import {
  DAY,
  WEEK,
  defineHrJob,
} from "../job.types.ts";
export const trainingRecordsJobs = [  defineHrJob({
    id: "training-records.record-count",
    category: "trainingRecords",
    task: "training-records.record-count",
    description:
      "Weekly row count for training-records (capacity review).",
    intervalMs: WEEK,
  }),
];
