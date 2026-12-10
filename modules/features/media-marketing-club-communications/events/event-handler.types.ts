import type { MktgDomainEvent } from "./event.types.ts";

export type MktgEventHandler = (
  event: MktgDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: MktgDomainEvent;
  receivedAt: string;
}
