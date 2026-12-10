import type { CompDomainEvent } from "./event.types.ts";

export type CompEventHandler = (
  event: CompDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CompDomainEvent;
  receivedAt: string;
}
