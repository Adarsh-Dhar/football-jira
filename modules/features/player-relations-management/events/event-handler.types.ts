import type { RelDomainEvent } from "./event.types.ts";

export type RelEventHandler = (
  event: RelDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: RelDomainEvent;
  receivedAt: string;
}
