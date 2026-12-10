import {
  mdayJobRegistry,
  type MdayJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  MdayJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface MdayJobTaskDispatcher {
  execute(
    task: MdayJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllMdayJobTasksConfigured(
  handlers: MdayJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      mdayJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following mday job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createMdayJobTaskDispatcher(
  handlers: MdayJobTaskHandlerMap,
): MdayJobTaskDispatcher {
  assertAllMdayJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for mday job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
