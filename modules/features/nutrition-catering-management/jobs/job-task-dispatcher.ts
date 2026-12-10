import {
  nutrJobRegistry,
  type NutrJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  NutrJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface NutrJobTaskDispatcher {
  execute(
    task: NutrJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllNutrJobTasksConfigured(
  handlers: NutrJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      nutrJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following nutr job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createNutrJobTaskDispatcher(
  handlers: NutrJobTaskHandlerMap,
): NutrJobTaskDispatcher {
  assertAllNutrJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for nutr job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
