import {
  DAY,
  defineCtrJob,
} from "../job.types.ts";

export const registrationJobs = [
  defineCtrJob({
    id: "registrations.pending-registration-review",
    category: "registrations",
    task: "registrations.pending-registration-review",
    description:
      "Pending registrations awaiting submission.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "registrations.due-soon-registration-review",
    category: "registrations",
    task: "registrations.due-soon-registration-review",
    description:
      "Registrations due within the next 14 days.",
    intervalMs: DAY,
  }),
];
