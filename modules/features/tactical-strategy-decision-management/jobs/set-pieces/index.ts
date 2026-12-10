import {
  DAY,
  defineTactJob,
  WEEK,
} from "../job.types.ts";

export const setPieceJobs = [
  defineTactJob({
    id: "set-pieces.library-review",
    category: "setPieces",
    task: "set-pieces.library-review",
    description:
      "Weekly review of set-piece library freshness per club.",
    intervalMs: WEEK,
  }),
];
