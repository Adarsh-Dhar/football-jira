import type { HrDomainEvent } from "./event.types.ts";
import type { HrEventName } from "./event-names.ts";
import type { HrEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class HrEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: HrEventName,
    handler: HrEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: HrDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
