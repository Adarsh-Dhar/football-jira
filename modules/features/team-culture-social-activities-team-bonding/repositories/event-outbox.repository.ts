import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { CultureDomainEvent } from "../events/event.types.ts";
import { databaseError } from "../errors/index.ts";
import type {
  EventOutboxRecord,
  EventOutboxRepository,
} from "../events/event-outbox.ts";

/**
 * Transactional outbox writer. Services call append() with the
 * same SqlClient transaction that persists the business change,
 * so the event is committed atomically with the data and the
 * outbox relay can deliver it afterwards.
 */
export class EventOutboxWriter {
  constructor(private readonly db: SqlClient) {}

  async append(event: CultureDomainEvent): Promise<void> {
    const result = await this.db.query<{ id: string }>(
      `INSERT INTO culture_event_outbox
         (club_id, event_type, payload)
       VALUES ($1, $2, $3::jsonb)
       RETURNING id`,
      [
        event.clubId ?? null,
        event.eventName,
        JSON.stringify(event),
      ],
    );

    if (!result.rows[0]) {
      throw databaseError("Failed to append event to outbox");
    }
  }
}

interface OutboxRow {
  id: string;
  event_type: string;
  payload: CultureDomainEvent | string;
  attempts: number;
}

/**
 * Postgres-backed outbox reader for the relay. claimPending
 * leases rows atomically with FOR UPDATE SKIP LOCKED so
 * multiple workers never process the same record.
 */
export class PostgresEventOutboxRepository
  implements EventOutboxRepository
{
  constructor(private readonly db: SqlClient) {}

  async append(
    event: CultureDomainEvent,
    transaction?: unknown,
  ): Promise<void> {
    const client = (transaction as SqlClient | undefined) ?? this.db;
    await new EventOutboxWriter(client).append(event);
  }

  async claimPending(input: {
    workerId: string;
    batchSize: number;
    leaseMs: number;
  }): Promise<EventOutboxRecord[]> {
    const result = await this.db.query<OutboxRow>(
      `UPDATE culture_event_outbox
       SET next_attempt_at = now() + ($2::int || ' milliseconds')::interval,
           attempts = attempts + 1
       WHERE id IN (
         SELECT id FROM culture_event_outbox
         WHERE status = 'pending' AND next_attempt_at <= now()
         ORDER BY next_attempt_at
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       RETURNING id, event_type, payload, attempts`,
      [input.batchSize, input.leaseMs],
    );

    return result.rows.map((row) => ({
      id: row.id,
      attempts: row.attempts,
      event:
        typeof row.payload === "string"
          ? (JSON.parse(row.payload) as CultureDomainEvent)
          : row.payload,
    }));
  }

  async markDispatched(id: string): Promise<void> {
    await this.db.query(
      `UPDATE culture_event_outbox
       SET status = 'published', published_at = now()
       WHERE id = $1`,
      [id],
    );
  }

  async markFailed(input: {
    id: string;
    error: string;
    retryable: boolean;
  }): Promise<void> {
    if (input.retryable) {
      await this.db.query(
        `UPDATE culture_event_outbox
         SET status = 'pending',
             next_attempt_at = now() + interval '30 seconds',
             last_error = $2
         WHERE id = $1`,
        [input.id, input.error],
      );
      return;
    }

    await this.db.query(
      `UPDATE culture_event_outbox
       SET status = 'failed', last_error = $2
       WHERE id = $1`,
      [input.id, input.error],
    );
  }
}
