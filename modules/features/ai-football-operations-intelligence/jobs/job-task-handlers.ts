import type { AiopsJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type AiopsJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type AiopsJobTaskHandlerMap = Partial<
  Record<AiopsJobTask, AiopsJobTaskHandler>
>;
