import {
  accomJobRegistry,
  type AccomJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  AccomJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface AccomJobTaskDispatcher {
  execute(
    task: AccomJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllAccomJobTasksConfigured(
  handlers: AccomJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      accomJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following accom job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createAccomJobTaskDispatcher(
  handlers: AccomJobTaskHandlerMap,
): AccomJobTaskDispatcher {
  assertAllAccomJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for accom job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
