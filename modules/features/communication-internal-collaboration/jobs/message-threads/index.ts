import {
  DAY,
  WEEK,
  defineCommsJob,
} from "../job.types.ts";
export const messageThreadsJobs = [  defineCommsJob({
    id: "message-threads.stale-record-review",
    category: "messageThreads",
    task: "message-threads.stale-record-review",
    description:
      "Open message-threads records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
