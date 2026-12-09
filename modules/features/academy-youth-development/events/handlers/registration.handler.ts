import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface RegistrationEffects {
  onSubmitted(event: AcademyDomainEvent): Promise<void>;
  onApproved(event: AcademyDomainEvent): Promise<void>;
  onRejected(event: AcademyDomainEvent): Promise<void>;
  onExpired(event: AcademyDomainEvent): Promise<void>;
}

export function registerRegistrationHandlers(
  registry: EventRegistry,
  effects: RegistrationEffects,
): () => void {
  const removers = [
    registry.register(
      ACADEMY_EVENT_NAMES.registrations.submitted,
      effects.onSubmitted,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.registrations.approved,
      effects.onApproved,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.registrations.rejected,
      effects.onRejected,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.registrations.expired,
      effects.onExpired,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
