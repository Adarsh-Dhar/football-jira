import type { FinDomainEvent } from "./event.types.ts";
import type { FinEventName } from "./event-names.ts";
import type { FinEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class FinEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: FinEventName,
    handler: FinEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: FinDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
