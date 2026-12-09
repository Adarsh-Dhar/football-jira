import {
  defineAcademyJob,
  DAY,
} from "../job.types.ts";

export const scholarshipJobs = [
  defineAcademyJob({
    id: "scholarships.expiry-check",
    category: "scholarships",
    task: "scholarships.expiry-check",
    description:
      "Expire awarded or renewed scholarships past their period end.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "scholarships.application-review",
    category: "scholarships",
    task: "scholarships.application-review",
    description:
      "Identify scholarship applications awaiting a decision.",
    intervalMs: DAY,
  }),
];
