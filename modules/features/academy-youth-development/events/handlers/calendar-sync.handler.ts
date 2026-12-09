import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface CalendarSyncEffects {
  sync(event: AcademyDomainEvent): Promise<void>;
}

export function registerCalendarSyncHandlers(
  registry: EventRegistry,
  effects: CalendarSyncEffects,
): () => void {
  const names = [
    ACADEMY_EVENT_NAMES.training.sessionScheduled,
    ACADEMY_EVENT_NAMES.training.sessionRescheduled,
    ACADEMY_EVENT_NAMES.training.sessionCancelled,
    ACADEMY_EVENT_NAMES.academyEvents.created,
    ACADEMY_EVENT_NAMES.academyEvents.updated,
    ACADEMY_EVENT_NAMES.academyEvents.cancelled,
  ] as const;

  return registry.registerMany(names, effects.sync);
}
