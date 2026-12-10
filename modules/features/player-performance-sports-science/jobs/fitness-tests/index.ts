import {
  DAY,
  definePerfJob,
} from "../job.types.ts";

export const fitnessTestJobs = [
  definePerfJob({
    id: "fitness-tests.upcoming-tests",
    category: "fitnessTests",
    task: "fitness-tests.upcoming-tests",
    description:
      "Identify fitness tests scheduled in the next 7 days.",
    intervalMs: DAY,
  }),

  definePerfJob({
    id: "fitness-tests.uncompleted",
    category: "fitnessTests",
    task: "fitness-tests.uncompleted",
    description:
      "Flag planned fitness tests whose scheduled date has passed.",
    intervalMs: DAY,
  }),
];
