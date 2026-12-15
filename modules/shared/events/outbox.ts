// Shared outbox helpers.
//
// Every module owns a `<prefix>_event_outbox` table with the same
// core columns (id, club_id, event_type/event_name, payload,
// published_at, attempts/last_error/next_attempt_at in most
// schemas). Producers append inside the SAME transaction as the
// business write; relays claim and dispatch. This module
// standardises the envelope, the retry policy and the dead-letter
// path - per-module relays keep their own claim queries because
// their schemas differ slightly.
import type { SqlClient } from "../eligibility/sql-client.ts";
import {
  createDomainEvent,
  parseDomainEvent,
  type DomainEventEnvelope,
  type DomainEventMeta,
} from "./envelope.ts";

/** Exponential backoff with a cap. */
export interface RetryPolicy {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  multiplier: number;
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 10,
  baseDelayMs: 5_000,
  maxDelayMs: 15 * 60_000,
  multiplier: 2,
};

/** Delay before attempt `attempts + 1` (0-based attempts so far). */
export function nextAttemptDelayMs(
  policy: RetryPolicy,
  attemptsSoFar: number,
): number {
  const delay =
    policy.baseDelayMs *
    Math.pow(policy.multiplier, Math.max(0, attemptsSoFar));
  return Math.min(delay, policy.maxDelayMs);
}

export function isDeadLetter(
  policy: RetryPolicy,
  attemptsSoFar: number,
): boolean {
  return attemptsSoFar + 1 >= policy.maxAttempts;
}

const TABLE_RE = /^[a-z][a-z0-9_]*_event_outbox$/;

/** Only ever interpolate whitelisted outbox table names. */
export function assertOutboxTable(table: string): string {
  if (!TABLE_RE.test(table)) {
    throw new Error(`Not an outbox table name: ${table}`);
  }
  return table;
}

/**
 * Append a canonical event to a module outbox. `table` must match
 * `<prefix>_event_outbox`. The payload column stores the full
 * envelope so foreign consumers can rehydrate it without the
 * producer's types.
 */
export async function appendOutboxEvent(
  db: SqlClient,
  table: string,
  eventName: string,
  payload: unknown,
  meta: DomainEventMeta,
): Promise<DomainEventEnvelope> {
  const event = createDomainEvent(eventName, payload, meta);
  const t = assertOutboxTable(table);
  await db.query(
    `INSERT INTO ${t} (club_id, event_type, payload)
     VALUES ($1, $2, $3::jsonb)`,
    [event.clubId, event.eventName, JSON.stringify(event)],
  );
  return event;
}

/**
 * Rehydrate an outbox row payload into a validated envelope.
 * Returns null for malformed rows - callers dead-letter them.
 */
export function outboxRowToEvent(row: {
  event_type?: string;
  event_name?: string;
  payload?: unknown;
}): DomainEventEnvelope | null {
  const raw =
    typeof row.payload === "string"
      ? safeJson(row.payload)
      : row.payload;
  if (raw && typeof raw === "object") {
    const candidate = raw as Record<string, unknown>;
    // Some producers store { eventName, ...envelope } or the bare
    // envelope; normalise the name field before validation.
    const eventName =
      candidate.eventName ??
      candidate.event_name ??
      row.event_type ??
      row.event_name;
    return parseDomainEvent({ ...candidate, eventName });
  }
  return null;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
