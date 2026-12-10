import type { CoachDomainEvent } from "./event.types.ts";
import type { CoachEventName } from "./event-names.ts";
import type { CoachEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CoachEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CoachEventName,
    handler: CoachEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CoachDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
