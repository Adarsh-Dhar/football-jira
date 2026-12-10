import type { FacDomainEvent } from "./event.types.ts";
import type { FacEventName } from "./event-names.ts";
import type { FacEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class FacEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: FacEventName,
    handler: FacEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: FacDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
