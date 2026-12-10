import type { WelfJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type WelfJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type WelfJobTaskHandlerMap = Partial<
  Record<WelfJobTask, WelfJobTaskHandler>
>;
