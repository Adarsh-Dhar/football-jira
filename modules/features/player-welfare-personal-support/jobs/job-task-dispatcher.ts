import {
  welfJobRegistry,
  type WelfJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  WelfJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface WelfJobTaskDispatcher {
  execute(
    task: WelfJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllWelfJobTasksConfigured(
  handlers: WelfJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      welfJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following welf job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createWelfJobTaskDispatcher(
  handlers: WelfJobTaskHandlerMap,
): WelfJobTaskDispatcher {
  assertAllWelfJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for welf job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
