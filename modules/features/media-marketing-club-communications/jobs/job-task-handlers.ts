import type { MktgJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type MktgJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type MktgJobTaskHandlerMap = Partial<
  Record<MktgJobTask, MktgJobTaskHandler>
>;
