import type { EthicsJobTask } from "./job-registry.ts";
import type { JobExecutionContext } from "./job.types.ts";

export type EthicsJobTaskHandler = (
  context: JobExecutionContext,
) => Promise<void>;

export type EthicsJobTaskHandlerMap = Partial<
  Record<EthicsJobTask, EthicsJobTaskHandler>
>;
