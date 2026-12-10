import type { PerfDomainEvent } from "./event.types.ts";
import type { PerfEventName } from "./event-names.ts";
import type { PerfEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class PerfEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: PerfEventName,
    handler: PerfEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: PerfDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
