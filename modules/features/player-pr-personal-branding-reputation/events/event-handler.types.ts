import type { PprDomainEvent } from "./event.types.ts";

export type PprEventHandler = (
  event: PprDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: PprDomainEvent;
  receivedAt: string;
}
