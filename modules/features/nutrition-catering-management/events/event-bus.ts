import type { NutrDomainEvent } from "./event.types.ts";
import type { NutrEventName } from "./event-names.ts";
import type { NutrEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class NutrEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: NutrEventName,
    handler: NutrEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: NutrDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
