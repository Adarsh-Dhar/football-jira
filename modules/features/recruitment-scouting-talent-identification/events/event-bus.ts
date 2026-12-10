import type { RecruitDomainEvent } from "./event.types.ts";
import type { RecruitEventName } from "./event-names.ts";
import type { RecruitEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class RecruitEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: RecruitEventName,
    handler: RecruitEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: RecruitDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
