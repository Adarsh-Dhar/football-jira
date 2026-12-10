import {
  squadJobRegistry,
  type SquadJobTask,
} from "./job-registry.ts";

import type {
  SquadJobTaskHandlerMap,
} from "./job-task-handlers.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

export interface SquadJobTaskDispatcher {
  execute(
    task: SquadJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllSquadJobTasksConfigured(
  handlers: SquadJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      squadJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following squad job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createSquadJobTaskDispatcher(
  handlers: SquadJobTaskHandlerMap,
): SquadJobTaskDispatcher {
  assertAllSquadJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for squad job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
