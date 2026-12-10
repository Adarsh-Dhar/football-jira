import type { AiopsDomainEvent } from "./event.types.ts";
import type { AiopsEventName } from "./event-names.ts";
import type { AiopsEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class AiopsEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: AiopsEventName,
    handler: AiopsEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: AiopsDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
