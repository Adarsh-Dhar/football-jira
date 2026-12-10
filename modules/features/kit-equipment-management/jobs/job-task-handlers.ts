import type { KitJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type KitJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type KitJobTaskHandlerMap = Partial<
  Record<KitJobTask, KitJobTaskHandler>
>;
