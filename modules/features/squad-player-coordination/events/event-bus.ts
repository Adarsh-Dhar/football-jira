import type { SquadDomainEvent } from "./event.types.ts";
import type { SquadEventName } from "./event-names.ts";
import type { SquadEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class SquadEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: SquadEventName,
    handler: SquadEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: SquadDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
