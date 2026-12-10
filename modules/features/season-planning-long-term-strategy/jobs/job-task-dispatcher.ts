import {
  seasonJobRegistry,
  type SeasonJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  SeasonJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface SeasonJobTaskDispatcher {
  execute(
    task: SeasonJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllSeasonJobTasksConfigured(
  handlers: SeasonJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      seasonJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following season job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createSeasonJobTaskDispatcher(
  handlers: SeasonJobTaskHandlerMap,
): SeasonJobTaskDispatcher {
  assertAllSeasonJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for season job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
