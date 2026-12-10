import type { FixtureDomainEvent } from "./event.types.ts";
import type { FixtureEventName } from "./event-names.ts";
import type { FixtureEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class FixtureEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: FixtureEventName,
    handler: FixtureEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: FixtureDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
