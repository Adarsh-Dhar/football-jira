import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface ReportingEffects {
  generate(event: AcademyDomainEvent): Promise<void>;
  deliver(event: AcademyDomainEvent): Promise<void>;
}

export function registerReportingHandlers(
  registry: EventRegistry,
  effects: ReportingEffects,
): () => void {
  const removers = [
    registry.register(
      ACADEMY_EVENT_NAMES.reports.requested,
      effects.generate,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.reports.deliveryRequested,
      effects.deliver,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
