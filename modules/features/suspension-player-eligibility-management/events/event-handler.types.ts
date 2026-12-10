import type { EligDomainEvent } from "./event.types.ts";

export type EligEventHandler = (
  event: EligDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: EligDomainEvent;
  receivedAt: string;
}
