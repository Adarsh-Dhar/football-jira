import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const appointmentJobs = [
  defineMedpJob({
    id: "appointments.upcoming-appointments",
    category: "appointments",
    task: "appointments.upcoming-appointments",
    description: "Medical appointments scheduled in the next 48 hours.",
    intervalMs: HOUR,
  }),

  defineMedpJob({
    id: "appointments.unresolved-past-appointments",
    category: "appointments",
    task: "appointments.unresolved-past-appointments",
    description: "Appointments still 'scheduled' more than 24h after their time.",
    intervalMs: DAY,
  }),
];
