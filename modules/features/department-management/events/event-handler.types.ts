import type { DepartmentDomainEvent } from "./event.types.ts";

export type DepartmentEventHandler = (
  event: DepartmentDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: DepartmentDomainEvent;
  receivedAt: string;
}
