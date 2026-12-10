import {
  finJobRegistry,
  type FinJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  FinJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface FinJobTaskDispatcher {
  execute(
    task: FinJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllFinJobTasksConfigured(
  handlers: FinJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      finJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following fin job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createFinJobTaskDispatcher(
  handlers: FinJobTaskHandlerMap,
): FinJobTaskDispatcher {
  assertAllFinJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for fin job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
