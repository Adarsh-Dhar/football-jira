import type { FacDomainEvent } from "./event.types.ts";

export type FacEventHandler = (
  event: FacDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: FacDomainEvent;
  receivedAt: string;
}
