import { randomUUID } from "node:crypto";
import type { CommsEventName } from "./event-names.ts";

export interface DomainEventMetadata {
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  correlationId: string;
  actorId?: string;
  causationId?: string;
}

export interface CommsDomainEvent<
  TName extends CommsEventName = CommsEventName,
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
  TName extends CommsEventName,
  TPayload,
>(
  eventName: TName,
  payload: TPayload,
  metadata: DomainEventMetadata,
): CommsDomainEvent<TName, TPayload> {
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
  TNameMap extends Record<string, CommsEventName>,
>(names: TNameMap) {
  return function createEvent<
    TKey extends keyof TNameMap,
    TPayload,
  >(
    key: TKey,
    payload: TPayload,
    metadata: DomainEventMetadata,
  ): CommsDomainEvent<TNameMap[TKey], TPayload> {
    return createDomainEvent(
      names[key],
      payload,
      metadata,
    );
  };
}
