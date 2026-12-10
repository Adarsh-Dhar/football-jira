import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const clearanceRequestJobs = [
  defineMedpJob({
    id: "clearance-requests.pending-decision",
    category: "clearanceRequests",
    task: "clearance-requests.pending-decision",
    description: "Clearance requests awaiting a decision for over 3 days.",
    intervalMs: DAY,
  }),

  defineMedpJob({
    id: "clearance-requests.upcoming-assessment",
    category: "clearanceRequests",
    task: "clearance-requests.upcoming-assessment",
    description: "Clearance requests scheduled for assessment soon.",
    intervalMs: DAY,
  }),
];
