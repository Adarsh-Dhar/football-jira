import type { SquadJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type SquadJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type SquadJobTaskHandlerMap = Partial<
  Record<SquadJobTask, SquadJobTaskHandler>
>;
