import type { HrDomainEvent } from "./event.types.ts";

export type HrEventHandler = (
  event: HrDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: HrDomainEvent;
  receivedAt: string;
}
