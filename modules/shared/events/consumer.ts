// Shared consumer registry with idempotent, retried dispatch.
//
// Consumers register handlers per event-name pattern
// ("squad.player.*", "injury.injury.reported", ...). Dispatch goes
// through processed_events claims so a logically delivered event is
// processed AT MOST ONCE per consumer even when transport retries
// occur; failures release the claim for the next tick, and events
// that exhaust the retry policy are written to
// shared_event_dead_letters instead of vanishing.
import type { SqlClient } from "../eligibility/sql-client.ts";
import {
  eventNameMatches,
  parseDomainEvent,
  type DomainEventEnvelope,
} from "./envelope.ts";
import {
  DEFAULT_RETRY_POLICY,
  isDeadLetter,
  type RetryPolicy,
} from "./outbox.ts";

export type EventHandler = (
  event: DomainEventEnvelope,
) => Promise<void>;

export interface ConsumerRegistration {
  /** Unique handler id, e.g. "squad:availability-sync". */
  id: string;
  /** Event-name pattern: exact name, "prefix." or "prefix.*". */
  pattern: string;
  handler: EventHandler;
}

export class SharedConsumerRegistry {
  private readonly registrations: ConsumerRegistration[] = [];

  register(registration: ConsumerRegistration): () => void {
    this.registrations.push(registration);
    return () => {
      const i = this.registrations.indexOf(registration);
      if (i >= 0) this.registrations.splice(i, 1);
    };
  }

  /** All registrations whose pattern matches the event name. */
  matching(eventName: string): ConsumerRegistration[] {
    return this.registrations.filter((r) =>
      eventNameMatches(eventName, r.pattern),
    );
  }

  list(): readonly ConsumerRegistration[] {
    return this.registrations;
  }
}

export interface DispatchOutcome {
  delivered: number;
  skipped: number;
  failed: number;
  deadLettered: number;
}

/**
 * Deliver one event to every matching consumer exactly once.
 *
 * Idempotency: each (consumer, eventId) pair is claimed in
 * processed_events before the handler runs; a duplicate delivery
 * is skipped. A handler failure releases the claim so a later
 * retry can succeed; once `policy.maxAttempts` failures are
 * recorded the event is dead-lettered and the claim is kept so it
 * is never retried again.
 *
 * When `db` is omitted the handlers still run, but without
 * idempotency - only use that for in-process/test dispatch.
 */
export async function dispatchDomainEvent(
  registry: SharedConsumerRegistry,
  rawEvent: unknown,
  options: {
    db?: SqlClient;
    policy?: RetryPolicy;
    attemptsSoFar?: number;
  } = {},
): Promise<DispatchOutcome> {
  const outcome: DispatchOutcome = {
    delivered: 0,
    skipped: 0,
    failed: 0,
    deadLettered: 0,
  };

  // Malformed events match nothing here; relays dead-letter them
  // at the transport level before dispatch.
  const event = parseDomainEvent(rawEvent);
  if (!event) {
    return outcome;
  }

  const policy = options.policy ?? DEFAULT_RETRY_POLICY;
  const attempts = options.attemptsSoFar ?? 0;

  for (const reg of registry.matching(event.eventName)) {
    const consumerKey = `${reg.id}`;
    const eventKey = `${event.clubId}:${event.eventId}`;

    if (options.db) {
      const claim = await options.db.query(
        `INSERT INTO processed_events (consumer, event_id, club_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (consumer, event_id) DO NOTHING
         RETURNING event_id`,
        [consumerKey, eventKey, event.clubId],
      );
      if ((claim.rows ?? []).length === 0) {
        outcome.skipped += 1;
        continue;
      }
    }

    try {
      await reg.handler(event);
      outcome.delivered += 1;
    } catch (error) {
      outcome.failed += 1;
      if (options.db) {
        if (isDeadLetter(policy, attempts)) {
          await recordDeadLetter(options.db, {
            consumer: consumerKey,
            event,
            attempts: attempts + 1,
            error:
              error instanceof Error ? error.message : String(error),
          });
          outcome.deadLettered += 1;
          // Keep the claim: a dead-lettered event must not retry.
        } else {
          // Release the claim so the next delivery attempt retries.
          await options.db
            .query(
              `DELETE FROM processed_events
               WHERE consumer = $1 AND event_id = $2`,
              [consumerKey, eventKey],
            )
            .catch(() => undefined);
        }
      }
    }
  }

  return outcome;
}

async function recordDeadLetter(
  db: SqlClient,
  input: {
    consumer: string;
    event: DomainEventEnvelope;
    attempts: number;
    error: string;
  },
): Promise<void> {
  await db.query(
    `INSERT INTO shared_event_dead_letters
       (club_id, consumer, event_id, event_name, payload, attempts, last_error)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
    [
      input.event.clubId,
      input.consumer,
      input.event.eventId,
      input.event.eventName,
      JSON.stringify(input.event),
      input.attempts,
      input.error.slice(0, 2000),
    ],
  );
}
