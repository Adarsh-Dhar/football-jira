import { briefingJobs } from "./briefings/index.ts";
import { calendarJobs } from "./calendar/index.ts";
import { notificationJobs } from "./notifications/index.ts";
import { kpiJobs } from "./kpis/index.ts";
import { widgetJobs } from "./widgets/index.ts";
import { reportJobs } from "./reports/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const commandCentreJobRegistry = [
  ...briefingJobs,
  ...calendarJobs,
  ...notificationJobs,
  ...kpiJobs,
  ...widgetJobs,
  ...reportJobs,
  ...maintenanceJobs,
] as const;

export type CommandCentreJob =
  (typeof commandCentreJobRegistry)[number];

export type CommandCentreJobId = CommandCentreJob["id"];

export type CommandCentreJobTask = CommandCentreJob["task"];

export const CMD_JOB_COUNT =
  commandCentreJobRegistry.length;

const jobIds = new Set<string>();

for (const job of commandCentreJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate club-command-centre job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (CMD_JOB_COUNT !== 14) {
  throw new Error(
    `Expected 14 club-command-centre jobs, found ${CMD_JOB_COUNT}`,
  );
}

export function getCommandCentreJobById(
  id: string,
): CommandCentreJob | undefined {
  return commandCentreJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCommandCentreJobsByCategory(
  category: CommandCentreJob["category"],
): CommandCentreJob[] {
  return commandCentreJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCommandCentreJobs(): CommandCentreJob[] {
  return commandCentreJobRegistry.filter(
    (job) => job.enabled,
  );
}
