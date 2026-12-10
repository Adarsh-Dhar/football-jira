import type { FixtureMatchweekJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type FixtureMatchweekJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type FixtureMatchweekJobTaskHandlerMap = Partial<
  Record<FixtureMatchweekJobTask, FixtureMatchweekJobTaskHandler>
>;
