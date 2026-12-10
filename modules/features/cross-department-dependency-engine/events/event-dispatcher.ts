import type { DependencyEngineDomainEvent } from "./event.types.ts";
import type { DependencyEngineEventName } from "./event-names.ts";
import { EventRegistry } from "./event-registry.ts";

export class EventDispatchError extends Error {
  constructor(
    public readonly eventName: string,
    public readonly failures: unknown[],
  ) {
    super(
      `${failures.length} handler(s) failed for ${eventName}`,
    );
    this.name = "EventDispatchError";
  }
}

export class EventDispatcher {
  constructor(
    private readonly registry: EventRegistry,
  ) {}

  async dispatch(event: DependencyEngineDomainEvent): Promise<void> {
    const handlers = this.registry.getHandlers(
      event.eventName as DependencyEngineEventName,
    );

    const results = await Promise.allSettled(
      handlers.map((handler) => handler(event)),
    );

    const failures = results
      .filter(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      )
      .map((result) => result.reason);

    if (failures.length > 0) {
      throw new EventDispatchError(
        event.eventName,
        failures,
      );
    }
  }
}
