import type { MediaDomainEvent } from "./event.types.ts";

export type MediaEventHandler = (
  event: MediaDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: MediaDomainEvent;
  receivedAt: string;
}
