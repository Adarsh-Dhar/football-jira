import {
  DAY,
  WEEK,
  defineNutrJob,
} from "../job.types.ts";
export const menusJobs = [  defineNutrJob({
    id: "menus.stale-record-review",
    category: "menus",
    task: "menus.stale-record-review",
    description:
      "Open menus records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
