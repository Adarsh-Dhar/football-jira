import {
  DAY,
  WEEK,
  defineAccomJob,
} from "../job.types.ts";
export const roomAllocationsJobs = [  defineAccomJob({
    id: "room-allocations.record-count",
    category: "roomAllocations",
    task: "room-allocations.record-count",
    description:
      "Weekly row count for room-allocations (capacity review).",
    intervalMs: WEEK,
  }),
];
