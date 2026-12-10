import type { CultureDomainEvent } from "./event.types.ts";
import type { CultureEventName } from "./event-names.ts";
import type { CultureEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CultureEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CultureEventName,
    handler: CultureEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CultureDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
