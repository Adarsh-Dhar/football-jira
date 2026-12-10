import type { WelfDomainEvent } from "./event.types.ts";

export type WelfEventHandler = (
  event: WelfDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: WelfDomainEvent;
  receivedAt: string;
}
