import type { AutomJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type AutomJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type AutomJobTaskHandlerMap = Partial<
  Record<AutomJobTask, AutomJobTaskHandler>
>;
