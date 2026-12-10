import type { FixtureDomainEvent } from "./event.types.ts";

export type FixtureEventHandler = (
  event: FixtureDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: FixtureDomainEvent;
  receivedAt: string;
}
