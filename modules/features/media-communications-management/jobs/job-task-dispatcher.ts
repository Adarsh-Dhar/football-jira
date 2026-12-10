import {
  mediaJobRegistry,
  type MediaJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  MediaJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface MediaJobTaskDispatcher {
  execute(
    task: MediaJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllMediaJobTasksConfigured(
  handlers: MediaJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      mediaJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following media job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createMediaJobTaskDispatcher(
  handlers: MediaJobTaskHandlerMap,
): MediaJobTaskDispatcher {
  assertAllMediaJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for media job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
