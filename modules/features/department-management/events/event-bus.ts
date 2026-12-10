import type { DepartmentDomainEvent } from "./event.types.ts";
import type { DepartmentEventName } from "./event-names.ts";
import type { DepartmentEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class DepartmentEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: DepartmentEventName,
    handler: DepartmentEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: DepartmentDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
