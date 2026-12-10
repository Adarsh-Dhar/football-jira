import type { MdayDomainEvent } from "./event.types.ts";

export type MdayEventHandler = (
  event: MdayDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: MdayDomainEvent;
  receivedAt: string;
}
