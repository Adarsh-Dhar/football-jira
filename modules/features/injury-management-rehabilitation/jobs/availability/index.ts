import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const availabilityJobs = [
  defineInjuryJob({
    id: "availability.expected-return-review",
    category: "availability",
    task: "availability.expected-return-review",
    description:
      "Current availability records whose expected return date has passed.",
    intervalMs: DAY,
  }),
];
