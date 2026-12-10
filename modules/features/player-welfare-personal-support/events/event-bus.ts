import type { WelfDomainEvent } from "./event.types.ts";
import type { WelfEventName } from "./event-names.ts";
import type { WelfEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class WelfEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: WelfEventName,
    handler: WelfEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: WelfDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
