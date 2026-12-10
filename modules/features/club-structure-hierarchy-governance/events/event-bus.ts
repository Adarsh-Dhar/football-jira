import type { GovDomainEvent } from "./event.types.ts";
import type { GovEventName } from "./event-names.ts";
import type { GovEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class GovEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: GovEventName,
    handler: GovEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: GovDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
