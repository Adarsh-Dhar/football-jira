import type { KitDomainEvent } from "./event.types.ts";

export type KitEventHandler = (
  event: KitDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: KitDomainEvent;
  receivedAt: string;
}
