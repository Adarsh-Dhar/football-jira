import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const availabilityFeedJobs = [
  defineMedpJob({
    id: "availability-feed.pending-review",
    category: "availabilityFeed",
    task: "availability-feed.pending-review",
    description: "Availability feed entries awaiting review for over 24 hours.",
    intervalMs: HOUR,
  }),

  defineMedpJob({
    id: "availability-feed.stale-received",
    category: "availabilityFeed",
    task: "availability-feed.stale-received",
    description: "Availability feed entries still 'received' after 7 days.",
    intervalMs: DAY,
  }),
];
