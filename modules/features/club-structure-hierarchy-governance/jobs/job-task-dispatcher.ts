import {
  govJobRegistry,
  type GovJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  GovJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface GovJobTaskDispatcher {
  execute(
    task: GovJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllGovJobTasksConfigured(
  handlers: GovJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      govJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following gov job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createGovJobTaskDispatcher(
  handlers: GovJobTaskHandlerMap,
): GovJobTaskDispatcher {
  assertAllGovJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for gov job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
