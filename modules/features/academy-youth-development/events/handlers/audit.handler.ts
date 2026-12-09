import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES, type AcademyEventName } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface DomainAuditWriter {
  write(entry: {
    eventId: string;
    eventName: string;
    clubId: string;
    aggregateType: string;
    aggregateId: string;
    actorId?: string;
    correlationId: string;
    occurredAt: string;
  }): Promise<void>;
}

function flattenStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];

  if (value && typeof value === "object") {
    return Object.values(value).flatMap(flattenStrings);
  }

  return [];
}

export function registerAuditHandler(
  registry: EventRegistry,
  audit: DomainAuditWriter,
): () => void {
  const names = [
    ...new Set(flattenStrings(ACADEMY_EVENT_NAMES)),
  ] as AcademyEventName[];

  const handler = async (
    event: AcademyDomainEvent,
  ): Promise<void> => {
    // Record event metadata only. Do not copy sensitive payloads.
    await audit.write({
      eventId: event.eventId,
      eventName: event.eventName,
      clubId: event.clubId,
      aggregateType: event.aggregateType,
      aggregateId: event.aggregateId,
      actorId: event.actorId,
      correlationId: event.correlationId,
      occurredAt: event.occurredAt,
    });
  };

  return registry.registerMany(names, handler);
}
