import type { SecDomainEvent } from "./event.types.ts";
import type { SecEventName } from "./event-names.ts";
import type { SecEventHandler } from "./event-handler.types.ts";

export class EventRegistry {
  private readonly handlers = new Map<
    SecEventName,
    Set<SecEventHandler>
  >();

  register(
    eventName: SecEventName,
    handler: SecEventHandler,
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
    eventNames: readonly SecEventName[],
    handler: SecEventHandler,
  ): () => void {
    const unregister = eventNames.map((name) =>
      this.register(name, handler),
    );

    return () => unregister.forEach((remove) => remove());
  }

  getHandlers(
    eventName: SecEventName,
  ): SecEventHandler[] {
    return [...(this.handlers.get(eventName) ?? [])];
  }

  listRegisteredEvents(): SecEventName[] {
    return [...this.handlers.keys()];
  }

  clear(): void {
    this.handlers.clear();
  }
}
