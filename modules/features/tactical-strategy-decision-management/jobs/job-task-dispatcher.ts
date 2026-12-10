import {
  tactJobRegistry,
  type TactJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  TactJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface TactJobTaskDispatcher {
  execute(
    task: TactJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllTactJobTasksConfigured(
  handlers: TactJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      tactJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following tact job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createTactJobTaskDispatcher(
  handlers: TactJobTaskHandlerMap,
): TactJobTaskDispatcher {
  assertAllTactJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for tact job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
