import {
  DAY,
  defineSquadJob,
} from "../job.types.ts";

export const emergencyContactJobs = [
  defineSquadJob({
    id: "emergency-contacts.missing",
    category: "emergencyContacts",
    task: "emergency-contacts.missing",
    description:
      "Active players without any emergency contact on file.",
    intervalMs: DAY,
  }),
];
