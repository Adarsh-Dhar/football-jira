import type { DiscDomainEvent } from "./event.types.ts";

export type DiscEventHandler = (
  event: DiscDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: DiscDomainEvent;
  receivedAt: string;
}
