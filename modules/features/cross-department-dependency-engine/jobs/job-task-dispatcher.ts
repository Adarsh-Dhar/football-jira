import {
  dependencyEngineJobRegistry,
  type DependencyEngineJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  DependencyEngineJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface DependencyEngineJobTaskDispatcher {
  execute(
    task: DependencyEngineJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllDependencyEngineJobTasksConfigured(
  handlers: DependencyEngineJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      dependencyEngineJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following dependency-engine job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createDependencyEngineJobTaskDispatcher(
  handlers: DependencyEngineJobTaskHandlerMap,
): DependencyEngineJobTaskDispatcher {
  assertAllDependencyEngineJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for dependency-engine job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
