import {
  commsJobRegistry,
  type CommsJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CommsJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CommsJobTaskDispatcher {
  execute(
    task: CommsJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCommsJobTasksConfigured(
  handlers: CommsJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      commsJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following comms job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCommsJobTaskDispatcher(
  handlers: CommsJobTaskHandlerMap,
): CommsJobTaskDispatcher {
  assertAllCommsJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for comms job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
