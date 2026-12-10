import {
  DAY,
  defineMedpJob,
  HOUR,
} from "../job.types.ts";

export const treatmentRoomJobs = [
  defineMedpJob({
    id: "treatment-rooms.upcoming-bookings",
    category: "treatmentRooms",
    task: "treatment-rooms.upcoming-bookings",
    description: "Treatment room bookings starting within 48 hours.",
    intervalMs: HOUR,
  }),

  defineMedpJob({
    id: "treatment-rooms.stale-bookings",
    category: "treatmentRooms",
    task: "treatment-rooms.stale-bookings",
    description: "Treatment room bookings past their end still 'booked'.",
    intervalMs: DAY,
  }),
];
