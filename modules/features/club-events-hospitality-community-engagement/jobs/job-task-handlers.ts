import type { CeventJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CeventJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CeventJobTaskHandlerMap = Partial<
  Record<CeventJobTask, CeventJobTaskHandler>
>;
