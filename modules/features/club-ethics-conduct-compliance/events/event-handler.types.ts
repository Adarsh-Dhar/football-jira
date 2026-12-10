import type { EthicsDomainEvent } from "./event.types.ts";

export type EthicsEventHandler = (
  event: EthicsDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: EthicsDomainEvent;
  receivedAt: string;
}
