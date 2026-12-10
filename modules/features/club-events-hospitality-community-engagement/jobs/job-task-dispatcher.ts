import {
  ceventJobRegistry,
  type CeventJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CeventJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CeventJobTaskDispatcher {
  execute(
    task: CeventJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCeventJobTasksConfigured(
  handlers: CeventJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      ceventJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following cevent job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCeventJobTaskDispatcher(
  handlers: CeventJobTaskHandlerMap,
): CeventJobTaskDispatcher {
  assertAllCeventJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for cevent job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
