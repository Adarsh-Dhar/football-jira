import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const careerDevelopmentJobs = [  defineWelfJob({
    id: "career-development.stale-record-review",
    category: "careerDevelopment",
    task: "career-development.stale-record-review",
    description:
      "Open career-development records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
