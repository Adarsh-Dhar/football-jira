import type { InjuryDomainEvent } from "./event.types.ts";
import type { InjuryEventName } from "./event-names.ts";
import type { InjuryEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class InjuryEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: InjuryEventName,
    handler: InjuryEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: InjuryDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
