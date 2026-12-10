import type { SecDomainEvent } from "./event.types.ts";
import type { SecEventName } from "./event-names.ts";
import type { SecEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class SecEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: SecEventName,
    handler: SecEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: SecDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
