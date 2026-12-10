import type { CoachDomainEvent } from "./event.types.ts";

export type CoachEventHandler = (
  event: CoachDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CoachDomainEvent;
  receivedAt: string;
}
