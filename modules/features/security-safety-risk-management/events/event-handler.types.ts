import type { SecDomainEvent } from "./event.types.ts";

export type SecEventHandler = (
  event: SecDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: SecDomainEvent;
  receivedAt: string;
}
