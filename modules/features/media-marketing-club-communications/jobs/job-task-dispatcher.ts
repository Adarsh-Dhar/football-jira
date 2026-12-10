import {
  mktgJobRegistry,
  type MktgJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  MktgJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface MktgJobTaskDispatcher {
  execute(
    task: MktgJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllMktgJobTasksConfigured(
  handlers: MktgJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      mktgJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following mktg job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createMktgJobTaskDispatcher(
  handlers: MktgJobTaskHandlerMap,
): MktgJobTaskDispatcher {
  assertAllMktgJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for mktg job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
