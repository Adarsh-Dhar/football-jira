import { randomUUID } from "node:crypto";

import type { DomainEventMetadata } from "../events/event.types.ts";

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
