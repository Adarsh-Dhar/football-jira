import type { AcademyDomainEvent } from "./event.types.ts";
import type { AcademyEventName } from "./event-names.ts";
import type { AcademyEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class AcademyEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: AcademyEventName,
    handler: AcademyEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: AcademyDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
