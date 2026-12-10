import type { SeasonJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type SeasonJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type SeasonJobTaskHandlerMap = Partial<
  Record<SeasonJobTask, SeasonJobTaskHandler>
>;
