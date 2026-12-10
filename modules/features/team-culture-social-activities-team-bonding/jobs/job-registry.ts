import { birthdaysJobs } from "./birthdays/index.ts";
import { celebrationsJobs } from "./celebrations/index.ts";
import { dietaryRequirementsJobs } from "./dietary-requirements/index.ts";
import { dinnerPlansJobs } from "./dinner-plans/index.ts";
import { eventsJobs } from "./events/index.ts";
import { expensesJobs } from "./expenses/index.ts";
import { feedbackJobs } from "./feedback/index.ts";
import { recognitionsJobs } from "./recognitions/index.ts";
import { rsvpsJobs } from "./rsvps/index.ts";
import { socialBudgetsJobs } from "./social-budgets/index.ts";
import { traditionsJobs } from "./traditions/index.ts";
import { transportJobs } from "./transport/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const cultureJobRegistry = [
  ...birthdaysJobs,
  ...celebrationsJobs,
  ...dietaryRequirementsJobs,
  ...dinnerPlansJobs,
  ...eventsJobs,
  ...expensesJobs,
  ...feedbackJobs,
  ...recognitionsJobs,
  ...rsvpsJobs,
  ...socialBudgetsJobs,
  ...traditionsJobs,
  ...transportJobs,
  ...maintenanceJobs,
] as const;

export type CultureJob = (typeof cultureJobRegistry)[number];

export type CultureJobId = CultureJob["id"];

export type CultureJobTask = CultureJob["task"];

export const CULTURE_JOB_COUNT = cultureJobRegistry.length;

const jobIds = new Set<string>();

for (const job of cultureJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate culture job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getCultureJobById(
  id: string,
): CultureJob | undefined {
  return cultureJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getCultureJobsByCategory(
  category: CultureJob["category"],
): CultureJob[] {
  return cultureJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledCultureJobs(): CultureJob[] {
  return cultureJobRegistry.filter(
    (job) => job.enabled,
  );
}
