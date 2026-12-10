import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const systemLinkJobs = [
  defineMedpJob({
    id: "system-links.stale-links",
    category: "systemLinks",
    task: "system-links.stale-links",
    description: "Active system links older than 90 days for review.",
    intervalMs: DAY,
  }),

  defineMedpJob({
    id: "system-links.orphaned-links",
    category: "systemLinks",
    task: "system-links.orphaned-links",
    description: "Active system links with no associated player.",
    intervalMs: DAY,
  }),
];
