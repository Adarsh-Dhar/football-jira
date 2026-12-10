import {
  DAY,
  WEEK,
  defineWelfJob,
} from "../job.types.ts";
export const counsellingAppointmentsJobs = [  defineWelfJob({
    id: "counselling-appointments.stale-record-review",
    category: "counsellingAppointments",
    task: "counselling-appointments.stale-record-review",
    description:
      "Open counselling-appointments records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
