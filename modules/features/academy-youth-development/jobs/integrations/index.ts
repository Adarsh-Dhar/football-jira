import {
  defineAcademyJob,
  HOUR,
  MINUTE,
} from "../job.types.ts";

export const integrationJobs = [
  defineAcademyJob({
    id: "integrations.integration-sync",
    category: "integrations",
    task: "integrations.integration-sync",
    description:
      "Run due data synchronisations with configured external providers.",
    intervalMs: 15 * MINUTE,
  }),

  defineAcademyJob({
    id: "integrations.integration-health-check",
    category: "integrations",
    task: "integrations.integration-health-check",
    description:
      "Check connectivity and operational health of configured integrations.",
    intervalMs: 5 * MINUTE,
  }),

  defineAcademyJob({
    id: "integrations.webhook-retry",
    category: "integrations",
    task: "integrations.webhook-retry",
    description:
      "Retry failed webhook event processing where retries remain permitted.",
    intervalMs: MINUTE,
  }),

  defineAcademyJob({
    id: "integrations.failed-integration-recovery",
    category: "integrations",
    task: "integrations.failed-integration-recovery",
    description:
      "Recover eligible failed integration operations.",
    intervalMs: 15 * MINUTE,
  }),

  defineAcademyJob({
    id: "integrations.stale-token-check",
    category: "integrations",
    task: "integrations.stale-token-check",
    description:
      "Identify expired or expiring provider credentials and initiate authorised token refresh or reauthorisation.",
    intervalMs: HOUR,
  }),

  defineAcademyJob({
    id: "integrations.outbox-dispatch",
    category: "integrations",
    task: "integrations.outbox-dispatch",
    description:
      "Relay pending event_outbox records to registered in-process and cross-module consumers with retry.",
    intervalMs: MINUTE,
  }),
];
