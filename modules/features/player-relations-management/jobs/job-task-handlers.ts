import type { RelJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type RelJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type RelJobTaskHandlerMap = Partial<
  Record<RelJobTask, RelJobTaskHandler>
>;
