import type { HrJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type HrJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type HrJobTaskHandlerMap = Partial<
  Record<HrJobTask, HrJobTaskHandler>
>;
