import {
  DAY,
  WEEK,
  defineLogiJob,
} from "../job.types.ts";
export const equipmentShipmentsJobs = [  defineLogiJob({
    id: "equipment-shipments.stale-record-review",
    category: "equipmentShipments",
    task: "equipment-shipments.stale-record-review",
    description:
      "Open equipment-shipments records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
