import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const dietaryRequirementsJobs = [  defineCultureJob({
    id: "dietary-requirements.record-count",
    category: "dietaryRequirements",
    task: "dietary-requirements.record-count",
    description:
      "Weekly row count for dietary-requirements (capacity review).",
    intervalMs: WEEK,
  }),
];
