import type { RecruitDomainEvent } from "./event.types.ts";
import type { RecruitEventName } from "./event-names.ts";
import type { RecruitEventHandler } from "./event-handler.types.ts";

export class EventRegistry {
  private readonly handlers = new Map<
    RecruitEventName,
    Set<RecruitEventHandler>
  >();

  register(
    eventName: RecruitEventName,
    handler: RecruitEventHandler,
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
    eventNames: readonly RecruitEventName[],
    handler: RecruitEventHandler,
  ): () => void {
    const unregister = eventNames.map((name) =>
      this.register(name, handler),
    );

    return () => unregister.forEach((remove) => remove());
  }

  getHandlers(
    eventName: RecruitEventName,
  ): RecruitEventHandler[] {
    return [...(this.handlers.get(eventName) ?? [])];
  }

  listRegisteredEvents(): RecruitEventName[] {
    return [...this.handlers.keys()];
  }

  clear(): void {
    this.handlers.clear();
  }
}
