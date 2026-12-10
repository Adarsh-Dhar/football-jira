import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const giftsHospitalityJobs = [  defineEthicsJob({
    id: "gifts-hospitality.stale-record-review",
    category: "giftsHospitality",
    task: "gifts-hospitality.stale-record-review",
    description:
      "Open gifts-hospitality records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
