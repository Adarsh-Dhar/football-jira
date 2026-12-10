import type { EligDomainEvent } from "./event.types.ts";
import type { EligEventName } from "./event-names.ts";
import type { EligEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class EligEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: EligEventName,
    handler: EligEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: EligDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
