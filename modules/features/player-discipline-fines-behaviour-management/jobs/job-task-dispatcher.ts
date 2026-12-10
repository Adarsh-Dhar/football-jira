import {
  discJobRegistry,
  type DiscJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  DiscJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface DiscJobTaskDispatcher {
  execute(
    task: DiscJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllDiscJobTasksConfigured(
  handlers: DiscJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      discJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following disc job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createDiscJobTaskDispatcher(
  handlers: DiscJobTaskHandlerMap,
): DiscJobTaskDispatcher {
  assertAllDiscJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for disc job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
