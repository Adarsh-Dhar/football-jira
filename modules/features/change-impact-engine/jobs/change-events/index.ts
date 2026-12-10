import { defineImpactJob, HOUR } from "../job.types.ts";

export const changeEventJobs = [
  defineImpactJob({
    id: "change-events.unassessed-review",
    category: "change-events",
    task: "change-events.unassessed-review",
    description:
      "Identify detected change events awaiting an impact assessment.",
    intervalMs: HOUR,
  }),
  defineImpactJob({
    id: "change-events.stale-actioned-review",
    category: "change-events",
    task: "change-events.stale-actioned-review",
    description:
      "Identify actioned change events that have not been closed.",
    intervalMs: 6 * HOUR,
  }),
];
