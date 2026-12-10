import type { CtrDomainEvent } from "./event.types.ts";
import type { CtrEventName } from "./event-names.ts";
import type { CtrEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CtrEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CtrEventName,
    handler: CtrEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CtrDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
