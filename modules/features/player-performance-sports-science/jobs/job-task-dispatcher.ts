import {
  perfSportsScienceJobRegistry,
  type PerfSportsScienceJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  PerfSportsScienceJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface PerfSportsScienceJobTaskDispatcher {
  execute(
    task: PerfSportsScienceJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllPerfSportsScienceJobTasksConfigured(
  handlers: PerfSportsScienceJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      perfSportsScienceJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following perf-sports-science job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createPerfSportsScienceJobTaskDispatcher(
  handlers: PerfSportsScienceJobTaskHandlerMap,
): PerfSportsScienceJobTaskDispatcher {
  assertAllPerfSportsScienceJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for perf-sports-science job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
