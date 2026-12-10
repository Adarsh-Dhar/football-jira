import {
  DAY,
  WEEK,
  defineRelJob,
} from "../job.types.ts";
export const surveyResponsesJobs = [  defineRelJob({
    id: "survey-responses.record-count",
    category: "surveyResponses",
    task: "survey-responses.record-count",
    description:
      "Weekly row count for survey-responses (capacity review).",
    intervalMs: WEEK,
  }),
];
