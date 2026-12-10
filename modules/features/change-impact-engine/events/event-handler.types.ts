import type { ImpactDomainEvent } from "./event.types.ts";

export type ImpactEventHandler = (
  event: ImpactDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: ImpactDomainEvent;
  receivedAt: string;
}
