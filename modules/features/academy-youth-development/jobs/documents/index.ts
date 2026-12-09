import {
  defineAcademyJob,
  DAY,
  MINUTE,
} from "../job.types.ts";

export const documentJobs = [
  defineAcademyJob({
    id: "documents.document-expiry-reminder",
    category: "documents",
    task: "documents.document-expiry-reminder",
    description:
      "Send reminders about documents approaching expiry.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "documents.document-expiry-check",
    category: "documents",
    task: "documents.document-expiry-check",
    description:
      "Identify expired documents and update their operational verification status.",
    intervalMs: DAY,
  }),

  defineAcademyJob({
    id: "documents.document-processing",
    category: "documents",
    task: "documents.document-processing",
    description:
      "Process uploaded documents, extract permitted metadata and initiate required scanning.",
    intervalMs: MINUTE,
  }),

  defineAcademyJob({
    id: "documents.document-verification-sync",
    category: "documents",
    task: "documents.document-verification-sync",
    description:
      "Retrieve document verification results from configured external providers.",
    intervalMs: 15 * MINUTE,
  }),

  defineAcademyJob({
    id: "documents.temporary-file-cleanup",
    category: "documents",
    task: "documents.temporary-file-cleanup",
    description:
      "Remove eligible temporary files and abandoned uploads according to retention rules.",
    intervalMs: DAY,
  }),
];
