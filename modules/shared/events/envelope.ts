// Canonical domain-event envelope for MATCHDAY OS.
//
// Every module publishes events in this shape (the per-module
// event.types.ts files are structurally identical). This module is
// the single definition consumers should validate against: schema
// checked on ingest, so a malformed or spoofed event can never
// reach a handler.
import { z } from "zod";

export const domainEventSchema = z.object({
  eventId: z.string().min(1),
  eventName: z
    .string()
    .regex(/^[a-z][a-z0-9_]*\.[a-z0-9_.]+$/, "invalid event name"),
  eventVersion: z.number().int().positive().default(1),
  occurredAt: z.string().min(1),
  clubId: z.string().min(1),
  aggregateType: z.string().min(1),
  aggregateId: z.string().min(1),
  actorId: z.string().optional(),
  correlationId: z.string().min(1),
  causationId: z.string().optional(),
  payload: z.unknown(),
});

export type DomainEventEnvelope = z.infer<typeof domainEventSchema>;

export interface DomainEventMeta {
  clubId: string;
  aggregateType: string;
  aggregateId: string;
  correlationId?: string;
  actorId?: string;
  causationId?: string;
}

let idFactory: () => string = () => crypto.randomUUID();

/** Tests may inject a deterministic id factory. */
export function configureEventIds(factory: () => string): void {
  idFactory = factory;
}

/**
 * Build a validated envelope. Throws ZodError on invalid input -
 * producers must never emit an event that fails its own schema.
 */
export function createDomainEvent<TPayload>(
  eventName: string,
  payload: TPayload,
  meta: DomainEventMeta,
): DomainEventEnvelope {
  return domainEventSchema.parse({
    eventId: idFactory(),
    eventName,
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    clubId: meta.clubId,
    aggregateType: meta.aggregateType,
    aggregateId: meta.aggregateId,
    actorId: meta.actorId,
    correlationId: meta.correlationId ?? crypto.randomUUID(),
    causationId: meta.causationId,
    payload,
  });
}

/**
 * Validate an untrusted event (outbox row, webhook, foreign
 * payload). Returns null instead of throwing so consumers can
 * dead-letter malformed events rather than crash the relay.
 */
export function parseDomainEvent(
  value: unknown,
): DomainEventEnvelope | null {
  const result = domainEventSchema.safeParse(value);
  return result.success ? result.data : null;
}

/** True when eventName equals `name` or starts with `prefix.`. */
export function eventNameMatches(
  eventName: string,
  pattern: string,
): boolean {
  if (pattern === "*") {
    return true;
  }
  if (pattern.endsWith(".*")) {
    return eventName.startsWith(pattern.slice(0, -1));
  }
  if (pattern.endsWith(".")) {
    return eventName.startsWith(pattern);
  }
  return eventName === pattern;
}
