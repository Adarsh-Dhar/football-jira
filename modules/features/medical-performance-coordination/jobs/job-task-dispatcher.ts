import {
  medicalPerformanceJobRegistry,
  type MedicalPerformanceJobTask,
} from "./job-registry.ts";

import type {
  JobExecutionContext,
} from "./job.types.ts";

import type {
  MedicalPerformanceJobTaskHandlerMap,
} from "./job-task-handlers.ts";

export interface MedicalPerformanceJobTaskDispatcher {
  execute(
    task: MedicalPerformanceJobTask,
    context: JobExecutionContext,
  ): Promise<void>;
}

export function assertAllMedicalPerformanceJobTasksConfigured(
  handlers: MedicalPerformanceJobTaskHandlerMap,
): void {
  const requiredTasks = [
    ...new Set(
      medicalPerformanceJobRegistry.map((job) => job.task),
    ),
  ];

  const missingTasks = requiredTasks.filter(
    (task) => typeof handlers[task] !== "function",
  );

  if (missingTasks.length > 0) {
    throw new Error(
      [
        "The following medical-performance job tasks have no implementation:",
        ...missingTasks.map((task) => `- ${task}`),
      ].join("\n"),
    );
  }
}

export function createMedicalPerformanceJobTaskDispatcher(
  handlers: MedicalPerformanceJobTaskHandlerMap,
): MedicalPerformanceJobTaskDispatcher {
  assertAllMedicalPerformanceJobTasksConfigured(handlers);

  return {
    async execute(task, context) {
      const handler = handlers[task];

      if (!handler) {
        throw new Error(
          `No implementation registered for medical-performance job task: ${task}`,
        );
      }

      await handler(context);
    },
  };
}
