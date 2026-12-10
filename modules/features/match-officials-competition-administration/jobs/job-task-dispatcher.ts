import {
  compJobRegistry,
  type CompJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CompJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CompJobTaskDispatcher {
  execute(
    task: CompJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCompJobTasksConfigured(
  handlers: CompJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      compJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following comp job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCompJobTaskDispatcher(
  handlers: CompJobTaskHandlerMap,
): CompJobTaskDispatcher {
  assertAllCompJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for comp job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
