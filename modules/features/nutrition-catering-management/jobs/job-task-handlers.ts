import type { NutrJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type NutrJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type NutrJobTaskHandlerMap = Partial<
  Record<NutrJobTask, NutrJobTaskHandler>
>;
