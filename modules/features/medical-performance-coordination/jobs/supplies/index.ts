import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const supplyJobs = [
  defineMedpJob({
    id: "supplies.low-stock",
    category: "supplies",
    task: "supplies.low-stock",
    description: "Supply items at or below their reorder level.",
    intervalMs: DAY,
  }),

  defineMedpJob({
    id: "supplies.unmanaged-items",
    category: "supplies",
    task: "supplies.unmanaged-items",
    description: "Supply items with no quantity tracking.",
    intervalMs: DAY,
  }),
];
