import type { CultureJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CultureJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CultureJobTaskHandlerMap = Partial<
  Record<CultureJobTask, CultureJobTaskHandler>
>;
