import {
  defineAcademyJob,
  DAY,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const attendanceJobs = [
  defineAcademyJob({
    id: "attendance.attendance-reminder",
    category: "attendance",
    task: "attendance.attendance-reminder",
    description:
      "Remind coaches to submit training attendance.",
    intervalMs: 30 * MINUTE,
  }),

  defineAcademyJob({
    id: "attendance.missing-attendance-detection",
    category: "attendance",
    task: "attendance.missing-attendance-detection",
    description:
      "Identify completed sessions without attendance records.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "attendance.repeated-absence-alert",
    category: "attendance",
    task: "attendance.repeated-absence-alert",
    description:
      "Identify repeated absence patterns for authorised review.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "attendance.attendance-summary",
    category: "attendance",
    task: "attendance.attendance-summary",
    description:
      "Calculate academy, team and player attendance summaries.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "attendance.attendance-reconciliation",
    category: "attendance",
    task: "attendance.attendance-reconciliation",
    description:
      "Identify discrepancies between imported and internal attendance records.",
    intervalMs: 6 * HOUR,
  }),
];
