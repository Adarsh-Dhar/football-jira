import { HOUR, defineEligJob } from "../job.types.ts";

export const reportJobs = [
  defineEligJob({
    id: "reports.generate-pending",
    category: "reports",
    task: "reports.generate-pending",
    description:
      "Generate squad eligibility reports that are still in requested state.",
    intervalMs: HOUR,
  }),
];
