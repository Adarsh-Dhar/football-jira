import type { CompDomainEvent } from "./event.types.ts";
import type { CompEventName } from "./event-names.ts";
import type { CompEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CompEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CompEventName,
    handler: CompEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CompDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
