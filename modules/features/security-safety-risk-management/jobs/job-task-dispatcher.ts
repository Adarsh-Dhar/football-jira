import {
  secJobRegistry,
  type SecJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  SecJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface SecJobTaskDispatcher {
  execute(
    task: SecJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllSecJobTasksConfigured(
  handlers: SecJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      secJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following sec job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createSecJobTaskDispatcher(
  handlers: SecJobTaskHandlerMap,
): SecJobTaskDispatcher {
  assertAllSecJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for sec job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
