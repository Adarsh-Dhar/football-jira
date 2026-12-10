import type { TactDomainEvent } from "./event.types.ts";
import type { TactEventName } from "./event-names.ts";
import type { TactEventHandler } from "./event-handler.types.ts";

export class EventRegistry {
  private readonly handlers = new Map<
    TactEventName,
    Set<TactEventHandler>
  >();

  register(
    eventName: TactEventName,
    handler: TactEventHandler,
  ): () => void {
    let bucket = this.handlers.get(eventName);

    if (!bucket) {
      bucket = new Set();
      this.handlers.set(eventName, bucket);
    }

    bucket.add(handler);

    return () => {
      bucket?.delete(handler);

      if (bucket?.size === 0) {
        this.handlers.delete(eventName);
      }
    };
  }

  registerMany(
    eventNames: readonly TactEventName[],
    handler: TactEventHandler,
  ): () => void {
    const unregister = eventNames.map((name) =>
      this.register(name, handler),
    );

    return () => unregister.forEach((remove) => remove());
  }

  getHandlers(
    eventName: TactEventName,
  ): TactEventHandler[] {
    return [...(this.handlers.get(eventName) ?? [])];
  }

  listRegisteredEvents(): TactEventName[] {
    return [...this.handlers.keys()];
  }

  clear(): void {
    this.handlers.clear();
  }
}
