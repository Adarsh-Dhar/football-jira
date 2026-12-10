import type { CommsJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CommsJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CommsJobTaskHandlerMap = Partial<
  Record<CommsJobTask, CommsJobTaskHandler>
>;
