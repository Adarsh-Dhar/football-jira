import {
  impactJobRegistry,
  type ImpactJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  ImpactJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface ImpactJobTaskDispatcher {
  execute(
    task: ImpactJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllImpactJobTasksConfigured(
  handlers: ImpactJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      impactJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following Impact job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createImpactJobTaskDispatcher(
  handlers: ImpactJobTaskHandlerMap,
): ImpactJobTaskDispatcher {
  assertAllImpactJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for Impact job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
