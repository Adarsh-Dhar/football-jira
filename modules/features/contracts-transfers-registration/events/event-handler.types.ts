import type { CtrDomainEvent } from "./event.types.ts";

export type CtrEventHandler = (
  event: CtrDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CtrDomainEvent;
  receivedAt: string;
}
