import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface SafeguardingEffects {
  notifyAuthorisedOfficer(event: AcademyDomainEvent): Promise<void>;
  recordRestrictedAudit(event: AcademyDomainEvent): Promise<void>;
}

export function registerSafeguardingHandlers(
  registry: EventRegistry,
  effects: SafeguardingEffects,
): () => void {
  const names = [
    ACADEMY_EVENT_NAMES.safeguarding.reportSubmitted,
    ACADEMY_EVENT_NAMES.safeguarding.caseCreated,
    ACADEMY_EVENT_NAMES.safeguarding.caseAssigned,
    ACADEMY_EVENT_NAMES.safeguarding.caseStatusChanged,
    ACADEMY_EVENT_NAMES.safeguarding.reviewRecorded,
  ] as const;

  const handler = async (
    event: AcademyDomainEvent,
  ): Promise<void> => {
    await effects.recordRestrictedAudit(event);

    if (
      event.eventName ===
        ACADEMY_EVENT_NAMES.safeguarding.reportSubmitted ||
      event.eventName ===
        ACADEMY_EVENT_NAMES.safeguarding.caseCreated
    ) {
      await effects.notifyAuthorisedOfficer(event);
    }
  };

  return registry.registerMany(names, handler);
}
