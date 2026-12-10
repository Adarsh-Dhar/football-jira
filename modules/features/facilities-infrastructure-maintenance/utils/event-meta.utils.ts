import { randomUUID } from "node:crypto";
import type { DomainEventMetadata } from "../events/event.types.ts";

/**
 * Standard domain-event metadata envelope used by every
 * service when appending to the transactional outbox.
 */
export function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateType: string,
  aggregateId: string,
  correlationId?: string,
): DomainEventMetadata {
  return {
    clubId,
    aggregateType,
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}
