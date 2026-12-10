import type { CommsDomainEvent } from "./event.types.ts";

export type CommsEventHandler = (
  event: CommsDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CommsDomainEvent;
  receivedAt: string;
}
