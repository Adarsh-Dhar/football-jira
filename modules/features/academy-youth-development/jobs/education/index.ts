import {
  defineAcademyJob,
  DAY,
} from "../job.types.ts";

export const educationJobs = [
  defineAcademyJob({
    id: "education.commitment-review",
    category: "education",
    task: "education.commitment-review",
    description:
      "Review education commitments that are ending or past their end date.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "education.enrollment-status-review",
    category: "education",
    task: "education.enrollment-status-review",
    description:
      "Flag active commitments whose enrollment status needs review.",
    intervalMs: DAY,
  }),
];
