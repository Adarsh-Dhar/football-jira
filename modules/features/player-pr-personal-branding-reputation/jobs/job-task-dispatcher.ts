import {
  pprJobRegistry,
  type PprJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  PprJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface PprJobTaskDispatcher {
  execute(
    task: PprJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllPprJobTasksConfigured(
  handlers: PprJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      pprJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following ppr job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createPprJobTaskDispatcher(
  handlers: PprJobTaskHandlerMap,
): PprJobTaskDispatcher {
  assertAllPprJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for ppr job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
