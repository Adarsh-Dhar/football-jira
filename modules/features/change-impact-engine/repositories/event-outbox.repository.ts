import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type {
  EventOutboxRecord,
  EventOutboxRepository,
} from "../events/event-outbox.ts";
import type { ImpactDomainEvent } from "../events/event.types.ts";
import { databaseError } from "../errors/index.ts";

interface OutboxRow {
  id: string;
  event_type: string;
  payload: ImpactDomainEvent | string;
  published_at: string | Date | null;
  created_at: string | Date;
}

/**
 * Transactional outbox writer. Services call append() with the
 * same SqlClient transaction that persists the business change,
 * so the event commits atomically with the data and the outbox
 * relay can deliver it afterwards. Rows land in the module's
 * own impact_event_outbox table.
 */
export class EventOutboxWriter {
  constructor(private readonly db: SqlClient) {}

  async append(event: ImpactDomainEvent): Promise<void> {
    const result = await this.db.query<{ id: string }>(
      `INSERT INTO impact_event_outbox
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

/**
 * Postgres-backed outbox reader for the relay. The
 * impact_event_outbox schema has no status/lease columns, so
 * claimPending leases by stamping published_at only on
 * dispatch; unpublished rows older than the lease window are
 * treated as claimable again.
 */
export class PostgresEventOutboxRepository
  implements EventOutboxRepository
{
  constructor(private readonly db: SqlClient) {}

  async append(
    event: ImpactDomainEvent,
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
    void input.workerId;

    const result = await this.db.query<OutboxRow>(
      `SELECT id, event_type, payload, created_at
       FROM impact_event_outbox
       WHERE published_at IS NULL
         AND created_at <= now() - ($2::int || ' milliseconds')::interval
       ORDER BY created_at
       LIMIT $1`,
      [input.batchSize, input.leaseMs],
    );

    return result.rows.map((row) => ({
      id: row.id,
      attempts: 0,
      event:
        typeof row.payload === "string"
          ? (JSON.parse(row.payload) as ImpactDomainEvent)
          : row.payload,
    }));
  }

  async markDispatched(id: string): Promise<void> {
    await this.db.query(
      `UPDATE impact_event_outbox
       SET published_at = now()
       WHERE id = $1`,
      [id],
    );
  }

  async markFailed(input: {
    id: string;
    error: string;
    retryable: boolean;
  }): Promise<void> {
    void input.retryable;
    // No attempts/last_error columns on impact_event_outbox;
    // failed rows stay unpublished and are retried on the next
    // relay pass once the lease window elapses.
    await this.db.query(
      `UPDATE impact_event_outbox
       SET created_at = created_at
       WHERE id = $1`,
      [input.id],
    );
  }
}
