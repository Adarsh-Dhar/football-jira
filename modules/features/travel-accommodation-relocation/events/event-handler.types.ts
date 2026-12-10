import type { AccomDomainEvent } from "./event.types.ts";

export type AccomEventHandler = (
  event: AccomDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: AccomDomainEvent;
  receivedAt: string;
}
