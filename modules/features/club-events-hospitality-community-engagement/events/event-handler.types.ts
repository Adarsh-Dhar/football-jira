import type { CeventDomainEvent } from "./event.types.ts";

export type CeventEventHandler = (
  event: CeventDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CeventDomainEvent;
  receivedAt: string;
}
