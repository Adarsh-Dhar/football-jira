import {
  DAY,
  HOUR,
  definePerfJob,
} from "../job.types.ts";

export const gpsImportJobs = [
  definePerfJob({
    id: "gps-imports.pending-review",
    category: "gpsImports",
    task: "gps-imports.pending-review",
    description:
      "Flag GPS imports stuck in pending for over an hour.",
    intervalMs: HOUR,
  }),

  definePerfJob({
    id: "gps-imports.failed-review",
    category: "gpsImports",
    task: "gps-imports.failed-review",
    description:
      "Review GPS imports that failed in the last 7 days.",
    intervalMs: DAY,
  }),
];
