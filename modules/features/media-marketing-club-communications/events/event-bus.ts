import type { MktgDomainEvent } from "./event.types.ts";
import type { MktgEventName } from "./event-names.ts";
import type { MktgEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class MktgEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: MktgEventName,
    handler: MktgEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: MktgDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
