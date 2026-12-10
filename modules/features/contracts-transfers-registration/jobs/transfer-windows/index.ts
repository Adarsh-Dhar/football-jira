import {
  DAY,
  defineCtrJob,
  HOUR,
} from "../job.types.ts";

export const transferWindowJobs = [
  defineCtrJob({
    id: "transfer-windows.upcoming-window-review",
    category: "transferWindows",
    task: "transfer-windows.upcoming-window-review",
    description:
      "Transfer windows opening within the next 14 days.",
    intervalMs: DAY,
  }),

  defineCtrJob({
    id: "transfer-windows.closing-soon-review",
    category: "transferWindows",
    task: "transfer-windows.closing-soon-review",
    description:
      "Open transfer windows closing within 48 hours.",
    intervalMs: HOUR,
  }),
];
