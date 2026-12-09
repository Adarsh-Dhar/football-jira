import type { SqlClient } from "../../database/database.types.ts";
import { EventRegistry } from "../event-registry.ts";
import type { AcademyDomainEvent } from "../event.types.ts";
import type { AcademyEventName } from "../event-names.ts";
import type { AcademyEventHandler } from "../event-handler.types.ts";

/**
 * Reverse-direction contract: first-team modules emit these
 * events when an academy-origin player is injured, loaned or
 * released. Academy only consumes availability-level signals —
 * never medical detail.
 *
 *   squad.player.loan_started   -> player status 'inactive'
 *   squad.player.returned       -> player status 'active'
 *   ctr.player.released         -> player status 'inactive'
 *   ctr.loan.completed          -> player status 'active'
 *   injury.player.injured       -> audit only (no status change)
 *   injury.player.cleared       -> audit only (no status change)
 */
export const EXTERNAL_ACADEMY_EVENTS = [
  "squad.player.loan_started",
  "squad.player.returned",
  "ctr.player.released",
  "ctr.loan.completed",
  "injury.player.injured",
  "injury.player.cleared",
] as const;

const STATUS_BY_EVENT: Record<string, string | null> = {
  "squad.player.loan_started": "inactive",
  "squad.player.returned": "active",
  "ctr.player.released": "inactive",
  "ctr.loan.completed": "active",
  "injury.player.injured": null,
  "injury.player.cleared": null,
};

async function claimReverseEvent(
  db: SqlClient,
  consumer: string,
  event: AcademyDomainEvent,
): Promise<boolean> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO processed_events (consumer, event_id, club_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (consumer, event_id) DO NOTHING
     RETURNING id`,
    [
      consumer,
      event.eventId ??
        `${event.eventName}:${event.aggregateId}:${event.occurredAt}`,
      event.clubId,
    ],
  );
  return Boolean(result.rows[0]);
}

export function registerExternalStatusConsumers(
  registry: EventRegistry,
  db: SqlClient,
): () => void {
  const handler: AcademyEventHandler = async (
    event: AcademyDomainEvent,
  ) => {
    const playerId =
      (event.payload as { playerId?: string } | undefined)
        ?.playerId ?? event.aggregateId;
    if (!playerId) return;

    if (
      !(await claimReverseEvent(db, "academy-youth-development", event))
    ) {
      return;
    }

    const nextStatus = STATUS_BY_EVENT[event.eventName];
    if (nextStatus) {
      await db.query(
        `UPDATE academy_players
         SET status = $3, updated_at = now()
         WHERE club_id = $1 AND id = $2`,
        [event.clubId, playerId, nextStatus],
      );
    }

    await db.query(
      `INSERT INTO audit_logs
         (club_id, actor_id, actor_type, action, resource_type,
          resource_id, outcome, metadata)
       VALUES ($1, $2, 'system', 'external_status_received',
               'player', $3, 'success', $4::jsonb)`,
      [
        event.clubId,
        event.actorId ?? null,
        playerId,
        JSON.stringify({
          sourceEvent: event.eventName,
          sourceEventId: event.eventId,
          correlationId: event.correlationId,
        }),
      ],
    );
  };

  const removers = EXTERNAL_ACADEMY_EVENTS.map((name) =>
    registry.register(name as AcademyEventName, handler),
  );
  return () => removers.forEach((remove) => remove());
}
