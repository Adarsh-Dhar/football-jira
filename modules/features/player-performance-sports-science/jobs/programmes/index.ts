import {
  WEEK,
  definePerfJob,
} from "../job.types.ts";

export const programmeJobs = [
  definePerfJob({
    id: "programmes.active-review",
    category: "programmes",
    task: "programmes.active-review",
    description:
      "Weekly review of active strength & conditioning programmes.",
    intervalMs: WEEK,
  }),
];
