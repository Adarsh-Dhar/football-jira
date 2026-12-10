import { EventRegistry } from "../event-registry.ts";
import { CMD_EVENT_NAMES } from "../event-names.ts";
import type { CommandCentreEventName } from "../event-names.ts";
import type { CommandCentreDomainEvent } from "../event.types.ts";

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
    ...new Set(flattenStrings(CMD_EVENT_NAMES)),
  ] as CommandCentreEventName[];

  const handler = async (
    event: CommandCentreDomainEvent,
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
