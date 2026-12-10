import {
  defineCommandCentreJob,
  WEEK,
} from "../job.types.ts";

export const widgetJobs = [
  defineCommandCentreJob({
    id: "widgets.disabled-widget-review",
    category: "widgets",
    task: "widgets.disabled-widget-review",
    description:
      "Review disabled dashboard widgets for re-enablement or removal.",
    intervalMs: WEEK,
  }),
];
