import {
  defineAcademyJob,
  DAY,
} from "../job.types.ts";

export const coachJobs = [
  defineAcademyJob({
    id: "coaches.qualification-expiry-check",
    category: "coaches",
    task: "coaches.qualification-expiry-check",
    description:
      "Identify coaching qualifications approaching expiry.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "coaches.safeguarding-training-reminder",
    category: "coaches",
    task: "coaches.safeguarding-training-reminder",
    description:
      "Send reminders for required safeguarding training.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "coaches.dbs-renewal-reminder",
    category: "coaches",
    task: "coaches.dbs-renewal-reminder",
    description:
      "Identify staff checks requiring renewal or administrative review.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "coaches.coach-assignment-review",
    category: "coaches",
    task: "coaches.coach-assignment-review",
    description:
      "Identify teams with missing or outdated coach assignments.",
    intervalMs: DAY,
  }),
];
