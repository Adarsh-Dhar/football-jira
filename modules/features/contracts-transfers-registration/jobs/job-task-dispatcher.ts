import {
  ctrJobRegistry,
  type CtrJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CtrJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CtrJobTaskDispatcher {
  execute(
    task: CtrJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCtrJobTasksConfigured(
  handlers: CtrJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      ctrJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following ctr job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCtrJobTaskDispatcher(
  handlers: CtrJobTaskHandlerMap,
): CtrJobTaskDispatcher {
  assertAllCtrJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for ctr job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
