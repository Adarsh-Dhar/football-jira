import {
  departmentManagementJobRegistry,
  type DepartmentManagementJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  DepartmentManagementJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface DepartmentManagementJobTaskDispatcher {
  execute(
    task: DepartmentManagementJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllDepartmentManagementJobTasksConfigured(
  handlers: DepartmentManagementJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      departmentManagementJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following department-management job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createDepartmentManagementJobTaskDispatcher(
  handlers: DepartmentManagementJobTaskHandlerMap,
): DepartmentManagementJobTaskDispatcher {
  assertAllDepartmentManagementJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for department-management job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
