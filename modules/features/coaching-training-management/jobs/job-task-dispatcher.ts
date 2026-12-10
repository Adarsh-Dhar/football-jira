import {
  coachingTrainingJobRegistry,
  type CoachingTrainingJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  CoachingTrainingJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface CoachingTrainingJobTaskDispatcher {
  execute(
    task: CoachingTrainingJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllCoachingTrainingJobTasksConfigured(
  handlers: CoachingTrainingJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      coachingTrainingJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following coaching-training job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createCoachingTrainingJobTaskDispatcher(
  handlers: CoachingTrainingJobTaskHandlerMap,
): CoachingTrainingJobTaskDispatcher {
  assertAllCoachingTrainingJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for coaching-training job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
