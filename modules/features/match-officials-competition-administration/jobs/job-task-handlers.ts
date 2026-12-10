import type { CompJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CompJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CompJobTaskHandlerMap = Partial<
  Record<CompJobTask, CompJobTaskHandler>
>;
