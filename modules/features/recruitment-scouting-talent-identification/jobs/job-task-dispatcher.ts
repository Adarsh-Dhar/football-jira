import {
  recruitJobRegistry,
  type RecruitJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  RecruitJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface RecruitJobTaskDispatcher {
  execute(
    task: RecruitJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllRecruitJobTasksConfigured(
  handlers: RecruitJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      recruitJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following recruit job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createRecruitJobTaskDispatcher(
  handlers: RecruitJobTaskHandlerMap,
): RecruitJobTaskDispatcher {
  assertAllRecruitJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for recruit job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
