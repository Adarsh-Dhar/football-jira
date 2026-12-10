import type { PerfDomainEvent } from "./event.types.ts";

export type PerfEventHandler = (
  event: PerfDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: PerfDomainEvent;
  receivedAt: string;
}
