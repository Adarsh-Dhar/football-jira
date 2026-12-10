import type { FacJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type FacJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type FacJobTaskHandlerMap = Partial<
  Record<FacJobTask, FacJobTaskHandler>
>;
