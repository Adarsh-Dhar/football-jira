import {
  sopJobRegistry,
  type SopJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  SopJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface SopJobTaskDispatcher {
  execute(
    task: SopJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllSopJobTasksConfigured(
  handlers: SopJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      sopJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following sop job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createSopJobTaskDispatcher(
  handlers: SopJobTaskHandlerMap,
): SopJobTaskDispatcher {
  assertAllSopJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for sop job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
