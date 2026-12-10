import type { MedpDomainEvent } from "./event.types.ts";

export type MedpEventHandler = (
  event: MedpDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: MedpDomainEvent;
  receivedAt: string;
}
