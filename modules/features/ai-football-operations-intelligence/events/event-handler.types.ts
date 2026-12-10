import type { AiopsDomainEvent } from "./event.types.ts";

export type AiopsEventHandler = (
  event: AiopsDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: AiopsDomainEvent;
  receivedAt: string;
}
