import type { SqlClient } from "../database/index.ts";
import type { DependencyEngineDomainEvent } from "../events/event.types.ts";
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

  async append(event: DependencyEngineDomainEvent): Promise<void> {
    const result = await this.db.query<{ id: string }>(
      `INSERT INTO dep_event_outbox
         (club_id, event_type, event_name, aggregate_type, aggregate_id, payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING id`,
      [
        event.clubId ?? null,
        event.eventName,
        event.eventName,
        event.aggregateType,
        event.aggregateId,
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
  event_name: string;
  payload: DependencyEngineDomainEvent | string;
  attempts: number;
}

/**
 * Postgres-backed outbox reader for the relay. claimPending
 * leases rows atomically with FOR UPDATE SKIP LOCKED inside a
 * single UPDATE, so concurrent workers never grab the same
 * event.
 */
export class PostgresEventOutboxRepository
  implements EventOutboxRepository
{
  constructor(private readonly db: SqlClient) {}

  async append(
    event: DependencyEngineDomainEvent,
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
      `UPDATE dep_event_outbox
       SET next_attempt_at = now() + ($2::int || ' milliseconds')::interval
       WHERE id IN (
         SELECT id FROM dep_event_outbox
         WHERE status = 'pending' AND next_attempt_at <= now()
         ORDER BY next_attempt_at
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       RETURNING id, event_name, payload, attempts`,
      [input.batchSize, input.leaseMs],
    );

    return result.rows.map((row) => ({
      id: row.id,
      attempts: row.attempts,
      event:
        typeof row.payload === "string"
          ? (JSON.parse(row.payload) as DependencyEngineDomainEvent)
          : row.payload,
    }));
  }

  async markDispatched(id: string): Promise<void> {
    await this.db.query(
      `UPDATE dep_event_outbox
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
    await this.db.query(
      `UPDATE dep_event_outbox
       SET attempts = attempts + 1,
           last_error = $2,
           status = CASE WHEN $3 THEN 'pending' ELSE 'failed' END,
           next_attempt_at = now() + interval '5 minutes'
       WHERE id = $1`,
      [input.id, input.error.slice(0, 2000), input.retryable],
    );
  }
}
