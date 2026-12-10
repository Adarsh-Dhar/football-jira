import type { DiscJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type DiscJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type DiscJobTaskHandlerMap = Partial<
  Record<DiscJobTask, DiscJobTaskHandler>
>;
