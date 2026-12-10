import type { NutrDomainEvent } from "./event.types.ts";

export type NutrEventHandler = (
  event: NutrDomainEvent,
) => Promise<void> | void;

export interface EventHandlerContext {
  event: NutrDomainEvent;
  receivedAt: string;
}
