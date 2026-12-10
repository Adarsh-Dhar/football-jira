import type { ImpactJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type ImpactJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type ImpactJobTaskHandlerMap = Partial<
  Record<ImpactJobTask, ImpactJobTaskHandler>
>;
