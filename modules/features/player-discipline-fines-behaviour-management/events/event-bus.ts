import type { DiscDomainEvent } from "./event.types.ts";
import type { DiscEventName } from "./event-names.ts";
import type { DiscEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class DiscEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: DiscEventName,
    handler: DiscEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: DiscDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
