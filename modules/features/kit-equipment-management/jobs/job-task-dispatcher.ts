import {
  kitJobRegistry,
  type KitJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  KitJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface KitJobTaskDispatcher {
  execute(
    task: KitJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllKitJobTasksConfigured(
  handlers: KitJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      kitJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following kit job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createKitJobTaskDispatcher(
  handlers: KitJobTaskHandlerMap,
): KitJobTaskDispatcher {
  assertAllKitJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for kit job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
