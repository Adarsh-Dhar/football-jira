import type { MdayJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type MdayJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type MdayJobTaskHandlerMap = Partial<
  Record<MdayJobTask, MdayJobTaskHandler>
>;
