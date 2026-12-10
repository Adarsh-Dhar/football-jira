import type { TactJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type TactJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type TactJobTaskHandlerMap = Partial<
  Record<TactJobTask, TactJobTaskHandler>
>;
