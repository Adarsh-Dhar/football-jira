import type { FinJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type FinJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type FinJobTaskHandlerMap = Partial<
  Record<FinJobTask, FinJobTaskHandler>
>;
