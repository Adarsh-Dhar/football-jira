import {
  DAY,
  WEEK,
  defineCultureJob,
} from "../job.types.ts";
export const birthdaysJobs = [  defineCultureJob({
    id: "birthdays.record-count",
    category: "birthdays",
    task: "birthdays.record-count",
    description:
      "Weekly row count for birthdays (capacity review).",
    intervalMs: WEEK,
  }),
];
