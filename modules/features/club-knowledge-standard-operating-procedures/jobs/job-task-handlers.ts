import type { SopJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type SopJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type SopJobTaskHandlerMap = Partial<
  Record<SopJobTask, SopJobTaskHandler>
>;
