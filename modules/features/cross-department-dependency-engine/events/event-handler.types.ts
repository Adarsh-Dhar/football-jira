import type { DependencyEngineDomainEvent } from "./event.types.ts";

export type DependencyEngineEventHandler = (
  event: DependencyEngineDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: DependencyEngineDomainEvent;
  receivedAt: string;
}
