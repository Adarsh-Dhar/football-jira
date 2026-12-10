import {
  commandCentreJobRegistry,
  type CommandCentreJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CommandCentreJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CommandCentreJobTaskDispatcher {
  execute(
    task: CommandCentreJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCommandCentreJobTasksConfigured(
  handlers: CommandCentreJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      commandCentreJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following Command-centre job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCommandCentreJobTaskDispatcher(
  handlers: CommandCentreJobTaskHandlerMap,
): CommandCentreJobTaskDispatcher {
  assertAllCommandCentreJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for Command-centre job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
