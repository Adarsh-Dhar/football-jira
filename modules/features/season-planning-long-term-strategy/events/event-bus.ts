import type { SeasonDomainEvent } from "./event.types.ts";
import type { SeasonEventName } from "./event-names.ts";
import type { SeasonEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class SeasonEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: SeasonEventName,
    handler: SeasonEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: SeasonDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
