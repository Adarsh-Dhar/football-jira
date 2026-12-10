import type { InjuryManagementJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type InjuryManagementJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type InjuryManagementJobTaskHandlerMap = Partial<
  Record<InjuryManagementJobTask, InjuryManagementJobTaskHandler>
>;
