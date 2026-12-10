import type { EligJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type EligJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type EligJobTaskHandlerMap = Partial<
  Record<EligJobTask, EligJobTaskHandler>
>;
