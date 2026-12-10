import type { AutomDomainEvent } from "./event.types.ts";

export type AutomEventHandler = (
  event: AutomDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: AutomDomainEvent;
  receivedAt: string;
}
