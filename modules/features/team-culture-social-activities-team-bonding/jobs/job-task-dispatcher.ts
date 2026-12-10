import {
  cultureJobRegistry,
  type CultureJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CultureJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CultureJobTaskDispatcher {
  execute(
    task: CultureJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCultureJobTasksConfigured(
  handlers: CultureJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      cultureJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following culture job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCultureJobTaskDispatcher(
  handlers: CultureJobTaskHandlerMap,
): CultureJobTaskDispatcher {
  assertAllCultureJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for culture job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
