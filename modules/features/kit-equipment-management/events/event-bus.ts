import type { KitDomainEvent } from "./event.types.ts";
import type { KitEventName } from "./event-names.ts";
import type { KitEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class KitEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: KitEventName,
    handler: KitEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: KitDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
