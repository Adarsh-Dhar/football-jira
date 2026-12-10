import {
  facJobRegistry,
  type FacJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  FacJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface FacJobTaskDispatcher {
  execute(
    task: FacJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllFacJobTasksConfigured(
  handlers: FacJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      facJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following fac job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createFacJobTaskDispatcher(
  handlers: FacJobTaskHandlerMap,
): FacJobTaskDispatcher {
  assertAllFacJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for fac job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
