import type { RecruitDomainEvent } from "./event.types.ts";

export type RecruitEventHandler = (
  event: RecruitDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: RecruitDomainEvent;
  receivedAt: string;
}
