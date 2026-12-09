import type { AcademyDomainEvent } from "./event.types.ts";

export type AcademyEventHandler = (
  event: AcademyDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: AcademyDomainEvent;
  receivedAt: string;
}
