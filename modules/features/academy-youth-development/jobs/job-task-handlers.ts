import type { AcademyJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type AcademyJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type AcademyJobTaskHandlerMap = Partial<
  Record<AcademyJobTask, AcademyJobTaskHandler>
>;
