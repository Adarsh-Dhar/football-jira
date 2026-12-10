import type { PprDomainEvent } from "./event.types.ts";
import type { PprEventName } from "./event-names.ts";
import type { PprEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class PprEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: PprEventName,
    handler: PprEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: PprDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
