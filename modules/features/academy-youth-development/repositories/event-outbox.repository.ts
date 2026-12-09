import type { SqlClient } from "../database/database.types.ts";
import type { AcademyDomainEvent } from "../events/event.types.ts";
import { databaseError } from "../errors/index.ts";

/**
 * Transactional outbox writer. Services call append() with the
 * same SqlClient transaction that persists the business change,
 * so the event is committed atomically with the data and the
 * outbox relay can deliver it afterwards.
 */
export class EventOutboxWriter {
  constructor(private readonly db: SqlClient) {}

  async append(event: AcademyDomainEvent): Promise<void> {
    const result = await this.db.query<{ id: string }>(
      `INSERT INTO event_outbox
         (club_id, event_name, aggregate_type, aggregate_id, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       RETURNING id`,
      [
        event.clubId ?? null,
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
