import type { AutomDomainEvent } from "./event.types.ts";
import type { AutomEventName } from "./event-names.ts";
import type { AutomEventHandler } from "./event-handler.types.ts";

export class EventRegistry {
  private readonly handlers = new Map<
    AutomEventName,
    Set<AutomEventHandler>
  >();

  register(
    eventName: AutomEventName,
    handler: AutomEventHandler,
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
    eventNames: readonly AutomEventName[],
    handler: AutomEventHandler,
  ): () => void {
    const unregister = eventNames.map((name) =>
      this.register(name, handler),
    );

    return () => unregister.forEach((remove) => remove());
  }

  getHandlers(
    eventName: AutomEventName,
  ): AutomEventHandler[] {
    return [...(this.handlers.get(eventName) ?? [])];
  }

  listRegisteredEvents(): AutomEventName[] {
    return [...this.handlers.keys()];
  }

  clear(): void {
    this.handlers.clear();
  }
}
