import { randomUUID } from "node:crypto";
import type { CeventEventName } from "./event-names.ts";

export interface DomainEventMetadata {
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  correlationId: string;
  actorId?: string;
  causationId?: string;
}

export interface CeventDomainEvent<
  TName extends CeventEventName = CeventEventName,
  TPayload = unknown,
> {
  eventId: string;
  eventName: TName;
  eventVersion: number;
  occurredAt: string;
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  actorId?: string;
  correlationId: string;
  causationId?: string;
  payload: TPayload;
}

export function createDomainEvent<
  TName extends CeventEventName,
  TPayload,
>(
  eventName: TName,
  payload: TPayload,
  metadata: DomainEventMetadata,
): CeventDomainEvent<TName, TPayload> {
  if (!metadata.clubId || !metadata.aggregateId) {
    throw new Error("clubId and aggregateId are required");
  }

  if (!metadata.aggregateType || !metadata.correlationId) {
    throw new Error(
      "aggregateType and correlationId are required",
    );
  }

  return {
    eventId: randomUUID(),
    eventName,
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    clubId: metadata.clubId,
    aggregateType: metadata.aggregateType,
    aggregateId: metadata.aggregateId,
    actorId: metadata.actorId,
    correlationId: metadata.correlationId,
    causationId: metadata.causationId,
    payload,
  };
}

export function createDomainEventFactory<
  TNameMap extends Record<string, CeventEventName>,
>(names: TNameMap) {
  return function createEvent<
    TKey extends keyof TNameMap,
    TPayload,
  >(
    key: TKey,
    payload: TPayload,
    metadata: DomainEventMetadata,
  ): CeventDomainEvent<TNameMap[TKey], TPayload> {
    return createDomainEvent(
      names[key],
      payload,
      metadata,
    );
  };
}
