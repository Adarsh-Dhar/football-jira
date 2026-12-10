import type { MediaDomainEvent } from "./event.types.ts";
import type { MediaEventName } from "./event-names.ts";
import type { MediaEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class MediaEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: MediaEventName,
    handler: MediaEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: MediaDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
