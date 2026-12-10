import type { GovJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type GovJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type GovJobTaskHandlerMap = Partial<
  Record<GovJobTask, GovJobTaskHandler>
>;
