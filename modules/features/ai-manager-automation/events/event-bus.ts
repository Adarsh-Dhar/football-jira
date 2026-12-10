import type { AutomDomainEvent } from "./event.types.ts";
import type { AutomEventName } from "./event-names.ts";
import type { AutomEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class AutomEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: AutomEventName,
    handler: AutomEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: AutomDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
