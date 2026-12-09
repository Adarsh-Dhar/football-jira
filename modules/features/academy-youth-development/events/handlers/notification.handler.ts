import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface NotificationEffects {
  dispatch(event: AcademyDomainEvent): Promise<void>;
  recordFailure(event: AcademyDomainEvent): Promise<void>;
}

export function registerNotificationHandlers(
  registry: EventRegistry,
  effects: NotificationEffects,
): () => void {
  const removers = [
    registry.register(
      ACADEMY_EVENT_NAMES.notifications.requested,
      effects.dispatch,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.notifications.deliveryFailed,
      effects.recordFailure,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
