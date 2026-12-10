import {
  DAY,
  defineInjuryJob,
} from "../job.types.ts";

export const milestoneJobs = [
  defineInjuryJob({
    id: "milestones.overdue-milestone",
    category: "milestones",
    task: "milestones.overdue-milestone",
    description:
      "Pending milestones whose target date has passed.",
    intervalMs: DAY,
  }),
];
