import type {
  DependencyEngineJobTask,
} from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type DependencyEngineJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type DependencyEngineJobTaskHandlerMap = Partial<
  Record<DependencyEngineJobTask, DependencyEngineJobTaskHandler>
>;
