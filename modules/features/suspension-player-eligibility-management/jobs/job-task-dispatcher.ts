import {
  eligJobRegistry,
  type EligJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  EligJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface EligJobTaskDispatcher {
  execute(
    task: EligJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllEligJobTasksConfigured(
  handlers: EligJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      eligJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following elig job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createEligJobTaskDispatcher(
  handlers: EligJobTaskHandlerMap,
): EligJobTaskDispatcher {
  assertAllEligJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for elig job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
