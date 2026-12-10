import { DAY, defineEligJob } from "../job.types.ts";

export const squadAlertJobs = [
  defineEligJob({
    id: "squad-alerts.open-review",
    category: "squadAlerts",
    task: "squad-alerts.open-review",
    description:
      "Review squad alerts left open for more than 24 hours.",
    intervalMs: DAY,
  }),
];
