import {
  aiopsJobRegistry,
  type AiopsJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  AiopsJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface AiopsJobTaskDispatcher {
  execute(
    task: AiopsJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllAiopsJobTasksConfigured(
  handlers: AiopsJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      aiopsJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following aiops job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createAiopsJobTaskDispatcher(
  handlers: AiopsJobTaskHandlerMap,
): AiopsJobTaskDispatcher {
  assertAllAiopsJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for aiops job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
