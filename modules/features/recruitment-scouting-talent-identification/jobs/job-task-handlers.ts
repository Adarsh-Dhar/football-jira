import type { RecruitJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type RecruitJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type RecruitJobTaskHandlerMap = Partial<
  Record<RecruitJobTask, RecruitJobTaskHandler>
>;
