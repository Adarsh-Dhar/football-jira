import type { CommandCentreDomainEvent } from "./event.types.ts";
import type { CommandCentreEventName } from "./event-names.ts";
import type { CommandCentreEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class CommandCentreEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: CommandCentreEventName,
    handler: CommandCentreEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: CommandCentreDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
