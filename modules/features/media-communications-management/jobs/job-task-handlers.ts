import type { MediaJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type MediaJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type MediaJobTaskHandlerMap = Partial<
  Record<MediaJobTask, MediaJobTaskHandler>
>;
