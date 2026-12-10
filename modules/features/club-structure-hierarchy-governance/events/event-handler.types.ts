import type { GovDomainEvent } from "./event.types.ts";

export type GovEventHandler = (
  event: GovDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: GovDomainEvent;
  receivedAt: string;
}
