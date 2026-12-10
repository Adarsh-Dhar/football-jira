import {
  relJobRegistry,
  type RelJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  RelJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface RelJobTaskDispatcher {
  execute(
    task: RelJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllRelJobTasksConfigured(
  handlers: RelJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      relJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following rel job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createRelJobTaskDispatcher(
  handlers: RelJobTaskHandlerMap,
): RelJobTaskDispatcher {
  assertAllRelJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for rel job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
