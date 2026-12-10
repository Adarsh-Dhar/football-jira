import type { LogiJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type LogiJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type LogiJobTaskHandlerMap = Partial<
  Record<LogiJobTask, LogiJobTaskHandler>
>;
