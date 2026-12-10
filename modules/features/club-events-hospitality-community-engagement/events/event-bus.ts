import type { CeventDomainEvent } from "./event.types.ts";
import type { CeventEventName } from "./event-names.ts";
import type { CeventEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CeventEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CeventEventName,
    handler: CeventEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CeventDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
