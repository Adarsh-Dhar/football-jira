import type { AccomDomainEvent } from "./event.types.ts";
import type { AccomEventName } from "./event-names.ts";
import type { AccomEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class AccomEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: AccomEventName,
    handler: AccomEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: AccomDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
