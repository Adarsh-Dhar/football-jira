import type { SopDomainEvent } from "./event.types.ts";

export type SopEventHandler = (
  event: SopDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: SopDomainEvent;
  receivedAt: string;
}
