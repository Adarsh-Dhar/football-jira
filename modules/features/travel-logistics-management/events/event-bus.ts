import type { LogiDomainEvent } from "./event.types.ts";
import type { LogiEventName } from "./event-names.ts";
import type { LogiEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class LogiEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: LogiEventName,
    handler: LogiEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: LogiDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
