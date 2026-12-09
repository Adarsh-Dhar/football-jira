import {
  defineAcademyJob,
  DAY,
  HOUR,
} from "../job.types.ts";

export const trialJobs = [
  defineAcademyJob({
    id: "trials.upcoming-trial-reminder",
    category: "trials",
    task: "trials.upcoming-trial-reminder",
    description:
      "Remind trial candidates, guardians and staff about upcoming trials.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "trials.trial-feedback-reminder",
    category: "trials",
    task: "trials.trial-feedback-reminder",
    description:
      "Remind coaches and scouts to submit trial feedback.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "trials.incomplete-trial-review",
    category: "trials",
    task: "trials.incomplete-trial-review",
    description:
      "Identify trial records missing evaluations or required information.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "trials.trial-outcome-followup",
    category: "trials",
    task: "trials.trial-outcome-followup",
    description:
      "Identify trial candidates with outstanding decisions or communications.",
    intervalMs: DAY,
  }),
];
