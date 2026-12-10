import type { LogiDomainEvent } from "./event.types.ts";

export type LogiEventHandler = (
  event: LogiDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: LogiDomainEvent;
  receivedAt: string;
}
