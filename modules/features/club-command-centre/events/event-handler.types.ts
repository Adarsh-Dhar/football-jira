import type { CommandCentreDomainEvent } from "./event.types.ts";

export type CommandCentreEventHandler = (
  event: CommandCentreDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: CommandCentreDomainEvent;
  receivedAt: string;
}
