import type { CommandCentreJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type CommandCentreJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type CommandCentreJobTaskHandlerMap = Partial<
  Record<CommandCentreJobTask, CommandCentreJobTaskHandler>
>;
