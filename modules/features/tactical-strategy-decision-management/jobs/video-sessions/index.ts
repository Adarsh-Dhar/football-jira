import {
  DAY,
  defineTactJob,
  HOUR,
} from "../job.types.ts";

export const videoSessionJobs = [
  defineTactJob({
    id: "video-sessions.upcoming-session-reminder",
    category: "videoSessions",
    task: "video-sessions.upcoming-session-reminder",
    description:
      "Planned video sessions scheduled within the next 48 hours.",
    intervalMs: HOUR,
  }),

  defineTactJob({
    id: "video-sessions.stale-planned-review",
    category: "videoSessions",
    task: "video-sessions.stale-planned-review",
    description:
      "Planned sessions whose scheduled time passed over 7 days ago.",
    intervalMs: DAY,
  }),
];
