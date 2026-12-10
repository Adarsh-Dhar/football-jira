import type { MedpDomainEvent } from "./event.types.ts";
import type { MedpEventName } from "./event-names.ts";
import type { MedpEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class MedpEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: MedpEventName,
    handler: MedpEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: MedpDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
