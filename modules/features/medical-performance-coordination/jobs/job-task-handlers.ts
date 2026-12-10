import type { MedicalPerformanceJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type MedicalPerformanceJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type MedicalPerformanceJobTaskHandlerMap = Partial<
  Record<MedicalPerformanceJobTask, MedicalPerformanceJobTaskHandler>
>;
