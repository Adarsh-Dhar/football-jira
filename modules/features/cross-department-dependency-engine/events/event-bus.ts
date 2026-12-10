import type { DependencyEngineDomainEvent } from "./event.types.ts";
import type { DependencyEngineEventName } from "./event-names.ts";
import type { DependencyEngineEventHandler } from "./event-handler.types.ts";
import { EventDispatcher } from "./event-dispatcher.ts";
import { EventRegistry } from "./event-registry.ts";

export class DependencyEngineEventBus {
  constructor(
    private readonly registry: EventRegistry,
    private readonly dispatcher: EventDispatcher,
  ) {}

  subscribe(
    eventName: DependencyEngineEventName,
    handler: DependencyEngineEventHandler,
  ): () => void {
    return this.registry.register(eventName, handler);
  }

  async publish(event: DependencyEngineDomainEvent): Promise<void> {
    await this.dispatcher.dispatch(event);
  }
}
