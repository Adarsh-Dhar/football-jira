import {
  injuryManagementJobRegistry,
  type InjuryManagementJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  InjuryManagementJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface InjuryManagementJobTaskDispatcher {
  execute(
    task: InjuryManagementJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllInjuryManagementJobTasksConfigured(
  handlers: InjuryManagementJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      injuryManagementJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following injury-management job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createInjuryManagementJobTaskDispatcher(
  handlers: InjuryManagementJobTaskHandlerMap,
): InjuryManagementJobTaskDispatcher {
  assertAllInjuryManagementJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for injury-management job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
