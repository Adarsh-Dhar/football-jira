import {
  hrJobRegistry,
  type HrJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  HrJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface HrJobTaskDispatcher {
  execute(
    task: HrJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllHrJobTasksConfigured(
  handlers: HrJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      hrJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following hr job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createHrJobTaskDispatcher(
  handlers: HrJobTaskHandlerMap,
): HrJobTaskDispatcher {
  assertAllHrJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for hr job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
