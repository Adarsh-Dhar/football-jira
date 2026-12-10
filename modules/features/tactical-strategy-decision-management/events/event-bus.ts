import type { TactDomainEvent } from "./event.types.ts";
import type { TactEventName } from "./event-names.ts";
import type { TactEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class TactEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: TactEventName,
    handler: TactEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: TactDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
