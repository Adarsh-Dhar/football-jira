import { agentCommunicationsJobs } from "./agent-communications/index.ts";
import { concernsRequestsJobs } from "./concerns-requests/index.ts";
import { contractDiscussionsJobs } from "./contract-discussions/index.ts";
import { developmentObjectivesJobs } from "./development-objectives/index.ts";
import { exitInterviewsJobs } from "./exit-interviews/index.ts";
import { feedbackSessionsJobs } from "./feedback-sessions/index.ts";
import { grievancesJobs } from "./grievances/index.ts";
import { leadershipGroupJobs } from "./leadership-group/index.ts";
import { meetingsJobs } from "./meetings/index.ts";
import { mentoringJobs } from "./mentoring/index.ts";
import { recognitionsJobs } from "./recognitions/index.ts";
import { surveyResponsesJobs } from "./survey-responses/index.ts";
import { surveysJobs } from "./surveys/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const relJobRegistry = [
  ...agentCommunicationsJobs,
  ...concernsRequestsJobs,
  ...contractDiscussionsJobs,
  ...developmentObjectivesJobs,
  ...exitInterviewsJobs,
  ...feedbackSessionsJobs,
  ...grievancesJobs,
  ...leadershipGroupJobs,
  ...meetingsJobs,
  ...mentoringJobs,
  ...recognitionsJobs,
  ...surveyResponsesJobs,
  ...surveysJobs,
  ...maintenanceJobs,
] as const;

export type RelJob = (typeof relJobRegistry)[number];

export type RelJobId = RelJob["id"];

export type RelJobTask = RelJob["task"];

export const REL_JOB_COUNT = relJobRegistry.length;

const jobIds = new Set<string>();

for (const job of relJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate rel job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

export function getRelJobById(
  id: string,
): RelJob | undefined {
  return relJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getRelJobsByCategory(
  category: RelJob["category"],
): RelJob[] {
  return relJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledRelJobs(): RelJob[] {
  return relJobRegistry.filter(
    (job) => job.enabled,
  );
}
