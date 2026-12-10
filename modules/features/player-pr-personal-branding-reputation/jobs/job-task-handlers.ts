import type { PprJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type PprJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type PprJobTaskHandlerMap = Partial<
  Record<PprJobTask, PprJobTaskHandler>
>;
