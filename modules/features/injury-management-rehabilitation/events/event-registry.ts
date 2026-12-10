import type { InjuryEventName } from "./event-names.ts";
import type { InjuryEventHandler } from "./event-handler.types.ts";

export class EventRegistry {
  private readonly handlers = new Map<
    InjuryEventName,
    Set<InjuryEventHandler>
  >();

  register(
    eventName: InjuryEventName,
    handler: InjuryEventHandler,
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
    eventNames: readonly InjuryEventName[],
    handler: InjuryEventHandler,
  ): () => void {
    const unregister = eventNames.map((name) =>
      this.register(name, handler),
    );

    return () => unregister.forEach((remove) => remove());
  }

  getHandlers(
    eventName: InjuryEventName,
  ): InjuryEventHandler[] {
    return [...(this.handlers.get(eventName) ?? [])];
  }

  listRegisteredEvents(): InjuryEventName[] {
    return [...this.handlers.keys()];
  }

  clear(): void {
    this.handlers.clear();
  }
}
