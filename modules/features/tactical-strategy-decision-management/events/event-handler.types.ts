import type { TactDomainEvent } from "./event.types.ts";

export type TactEventHandler = (
  event: TactDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: TactDomainEvent;
  receivedAt: string;
}
