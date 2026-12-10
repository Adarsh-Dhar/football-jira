import type { SquadDomainEvent } from "./event.types.ts";

export type SquadEventHandler = (
  event: SquadDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: SquadDomainEvent;
  receivedAt: string;
}
