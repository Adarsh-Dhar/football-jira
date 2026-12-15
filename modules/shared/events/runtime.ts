// Shared event runtime: the consumer registry plus the relay
// that feeds it.
//
// createSharedEventRuntime() wires the cross-department consumers
// that every module's outbox events should reach. Today that is
// the shared audit consumer: one row per domain event in
// shared_audit_events, giving ops a single club-wide event trail
// regardless of which module produced it. Later phases register
// task/calendar/notification consumers on the same registry.
import type { SqlClient } from "../eligibility/sql-client.ts";
import { EVENT_CATALOG } from "./event-catalog.ts";
import { SharedConsumerRegistry } from "./consumer.ts";
import { SharedEventRelay } from "./relay.ts";
import { registerSharedOpsConsumers } from "../operations/event-consumers.ts";
import type { DomainEventEnvelope } from "./envelope.ts";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Records every domain event in shared_audit_events. actorId is
 * only written when it is a real user uuid; non-user actors
 * ("system", job ids, ...) stay in metadata.
 */
async function writeSharedAuditEvent(
  db: SqlClient,
  event: DomainEventEnvelope,
): Promise<void> {
  await db.query(
    `INSERT INTO shared_audit_events
       (club_id, actor_user_id, action, resource_type, resource_id,
        metadata, correlation_id)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [
      event.clubId,
      event.actorId && UUID_RE.test(event.actorId)
        ? event.actorId
        : null,
      `event:${event.eventName}`,
      event.aggregateType,
      event.aggregateId,
      JSON.stringify({
        eventId: event.eventId,
        eventVersion: event.eventVersion,
        occurredAt: event.occurredAt,
        actorId: event.actorId ?? null,
        causationId: event.causationId ?? null,
        payload: event.payload ?? null,
      }),
      event.correlationId,
    ],
  );
}

/**
 * Subscribe the audit consumer to every published event prefix in
 * the catalog. All registrations share the consumer id
 * "shared:audit", so processed_events claims each event once even
 * though the handler is registered per prefix.
 */
export function registerSharedAuditConsumer(
  registry: SharedConsumerRegistry,
  db: SqlClient,
): void {
  const prefixes = new Set(
    Object.values(EVENT_CATALOG).map((entry) => entry.prefix),
  );
  for (const prefix of prefixes) {
    registry.register({
      id: "shared:audit",
      pattern: `${prefix}.`,
      handler: (event) => writeSharedAuditEvent(db, event),
    });
  }
}

export function createSharedEventRuntime(
  db: SqlClient,
  options: { workerId?: string } = {},
): {
  registry: SharedConsumerRegistry;
  relay: SharedEventRelay;
} {
  const registry = new SharedConsumerRegistry();
  registerSharedAuditConsumer(registry, db);
  registerSharedOpsConsumers(registry, db);
  const relay = new SharedEventRelay(db, registry, {
    workerId: options.workerId ?? `shared-relay-${process.pid}`,
  });
  return { registry, relay };
}
