import type { SopDomainEvent } from "./event.types.ts";
import type { SopEventName } from "./event-names.ts";
import type { SopEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class SopEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: SopEventName,
    handler: SopEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: SopDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
