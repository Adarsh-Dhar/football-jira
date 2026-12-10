import type { CultureDomainEvent } from "./event.types.ts";

export type CultureEventHandler = (
  event: CultureDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CultureDomainEvent;
  receivedAt: string;
}
