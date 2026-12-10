import {
  fixtureMatchweekJobRegistry,
  type FixtureMatchweekJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  FixtureMatchweekJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface FixtureMatchweekJobTaskDispatcher {
  execute(
    task: FixtureMatchweekJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllFixtureMatchweekJobTasksConfigured(
  handlers: FixtureMatchweekJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      fixtureMatchweekJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following fixture-matchweek job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createFixtureMatchweekJobTaskDispatcher(
  handlers: FixtureMatchweekJobTaskHandlerMap,
): FixtureMatchweekJobTaskDispatcher {
  assertAllFixtureMatchweekJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for fixture-matchweek job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
