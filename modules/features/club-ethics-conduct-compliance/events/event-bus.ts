import type { EthicsDomainEvent } from "./event.types.ts";
import type { EthicsEventName } from "./event-names.ts";
import type { EthicsEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class EthicsEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: EthicsEventName,
    handler: EthicsEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: EthicsDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
