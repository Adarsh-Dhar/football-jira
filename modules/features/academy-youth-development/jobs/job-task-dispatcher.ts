import {
  academyJobRegistry,
  type AcademyJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  AcademyJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface AcademyJobTaskDispatcher {
  execute(
    task: AcademyJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllAcademyJobTasksConfigured(
  handlers: AcademyJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      academyJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following Academy job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createAcademyJobTaskDispatcher(
  handlers: AcademyJobTaskHandlerMap,
): AcademyJobTaskDispatcher {
  assertAllAcademyJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for Academy job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
