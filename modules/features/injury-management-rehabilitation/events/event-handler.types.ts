import type { InjuryDomainEvent } from "./event.types.ts";

export type InjuryEventHandler = (
  event: InjuryDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: InjuryDomainEvent;
  receivedAt: string;
}
