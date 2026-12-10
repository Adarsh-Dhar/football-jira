import type { MdayDomainEvent } from "./event.types.ts";
import type { MdayEventName } from "./event-names.ts";
import type { MdayEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class MdayEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: MdayEventName,
    handler: MdayEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: MdayDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
