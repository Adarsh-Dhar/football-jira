import type { RelDomainEvent } from "./event.types.ts";
import type { RelEventName } from "./event-names.ts";
import type { RelEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class RelEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: RelEventName,
    handler: RelEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: RelDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
