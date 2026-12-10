import type { FinDomainEvent } from "./event.types.ts";

export type FinEventHandler = (
  event: FinDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: FinDomainEvent;
  receivedAt: string;
}
