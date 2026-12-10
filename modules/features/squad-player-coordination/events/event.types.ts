import { randomUUID } from "node:crypto";
import type { SquadEventName } from "./event-names.ts";

export interface DomainEventMetadata {
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  correlationId: string;
  actorId?: string;
  causationId?: string;
}

export interface SquadDomainEvent<
  TName extends SquadEventName = SquadEventName,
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
  TName extends SquadEventName,
  TPayload,
>(
  eventName: TName,
  payload: TPayload,
  metadata: DomainEventMetadata,
): SquadDomainEvent<TName, TPayload> {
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
  TNameMap extends Record<string, SquadEventName>,
>(names: TNameMap) {
  return function createEvent<
    TKey extends keyof TNameMap,
    TPayload,
  >(
    key: TKey,
    payload: TPayload,
    metadata: DomainEventMetadata,
  ): SquadDomainEvent<TNameMap[TKey], TPayload> {
    return createDomainEvent(
      names[key],
      payload,
      metadata,
    );
  };
}
