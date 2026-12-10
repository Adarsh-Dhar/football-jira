import type { EventRegistry } from "../event-registry.ts";
import type { InjuryDomainEvent } from "../event.types.ts";
import { INJURY_EVENT_NAMES } from "../event-names.ts";

export interface AuditEntry {
  eventId: string;
  eventName: string;
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  actorId?: string;
  correlationId: string;
  occurredAt: string;
}

export interface AuditSink {
  write(entry: AuditEntry): Promise<void>;
}

/**
 * Registers a handler that mirrors every domain event into
 * the module audit log (injury_audit_logs) for traceability.
 */
export function registerAuditHandler(
  registry: EventRegistry,
  sink: AuditSink,
): void {
  const handler = async (event: InjuryDomainEvent) => {
    await sink.write({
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

  registry.registerMany(
    Object.values(INJURY_EVENT_NAMES).flatMap((group) =>
      Object.values(group),
    ) as never,
    handler,
  );
}
