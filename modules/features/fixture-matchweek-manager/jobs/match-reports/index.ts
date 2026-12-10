import {
  DAY,
  defineFixtureJob,
} from "../job.types.ts";

export const matchReportJobs = [
  defineFixtureJob({
    id: "match-reports.missing-final",
    category: "matchReports",
    task: "match-reports.missing-final",
    description:
      "Played fixtures without a final match report.",
    intervalMs: DAY,
  }),

  defineFixtureJob({
    id: "match-reports.draft-review",
    category: "matchReports",
    task: "match-reports.draft-review",
    description:
      "Draft match reports older than 7 days.",
    intervalMs: DAY,
  }),
];
