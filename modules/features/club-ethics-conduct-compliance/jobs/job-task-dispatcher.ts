import {
  ethicsJobRegistry,
  type EthicsJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  EthicsJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface EthicsJobTaskDispatcher {
  execute(
    task: EthicsJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllEthicsJobTasksConfigured(
  handlers: EthicsJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      ethicsJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following ethics job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createEthicsJobTaskDispatcher(
  handlers: EthicsJobTaskHandlerMap,
): EthicsJobTaskDispatcher {
  assertAllEthicsJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for ethics job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
