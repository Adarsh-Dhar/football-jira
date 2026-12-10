import type { PerfSportsScienceJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type PerfSportsScienceJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type PerfSportsScienceJobTaskHandlerMap = Partial<
  Record<PerfSportsScienceJobTask, PerfSportsScienceJobTaskHandler>
>;
