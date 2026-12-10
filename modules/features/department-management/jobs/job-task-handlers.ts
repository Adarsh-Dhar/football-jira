import type {
  DepartmentManagementJobTask,
} from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type DepartmentManagementJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type DepartmentManagementJobTaskHandlerMap = Partial<
  Record<
    DepartmentManagementJobTask,
    DepartmentManagementJobTaskHandler
  >
>;
