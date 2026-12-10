import type { AccomJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type AccomJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type AccomJobTaskHandlerMap = Partial<
  Record<AccomJobTask, AccomJobTaskHandler>
>;
