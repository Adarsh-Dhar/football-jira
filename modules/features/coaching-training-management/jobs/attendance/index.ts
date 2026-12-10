import {
  DAY,
  defineCoachJob,
} from "../job.types.ts";

export const attendanceJobs = [
  defineCoachJob({
    id: "attendance.missing-session-attendance",
    category: "attendance",
    task: "attendance.missing-session-attendance",
    description:
      "Past sessions with no attendance records at all.",
    intervalMs: DAY,
  }),
];
