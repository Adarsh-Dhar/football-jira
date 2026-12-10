import type { CommsDomainEvent } from "./event.types.ts";
import type { CommsEventName } from "./event-names.ts";
import type { CommsEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CommsEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CommsEventName,
    handler: CommsEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CommsDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
