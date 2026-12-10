import type { SecJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type SecJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type SecJobTaskHandlerMap = Partial<
  Record<SecJobTask, SecJobTaskHandler>
>;
