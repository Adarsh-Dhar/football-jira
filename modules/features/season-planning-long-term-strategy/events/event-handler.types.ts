import type { SeasonDomainEvent } from "./event.types.ts";

export type SeasonEventHandler = (
  event: SeasonDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: SeasonDomainEvent;
  receivedAt: string;
}
