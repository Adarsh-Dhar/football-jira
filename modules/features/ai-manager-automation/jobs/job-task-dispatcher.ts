import {
  automJobRegistry,
  type AutomJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  AutomJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface AutomJobTaskDispatcher {
  execute(
    task: AutomJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllAutomJobTasksConfigured(
  handlers: AutomJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      automJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following autom job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createAutomJobTaskDispatcher(
  handlers: AutomJobTaskHandlerMap,
): AutomJobTaskDispatcher {
  assertAllAutomJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for autom job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
