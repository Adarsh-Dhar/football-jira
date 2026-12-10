import type { CtrJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CtrJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CtrJobTaskHandlerMap = Partial<
  Record<CtrJobTask, CtrJobTaskHandler>
>;
