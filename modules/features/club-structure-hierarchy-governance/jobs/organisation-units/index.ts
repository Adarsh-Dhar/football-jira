import {
  DAY,
  WEEK,
  defineGovJob,
} from "../job.types.ts";
export const organisationUnitsJobs = [  defineGovJob({
    id: "organisation-units.stale-record-review",
    category: "organisationUnits",
    task: "organisation-units.stale-record-review",
    description:
      "Open organisation-units records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
