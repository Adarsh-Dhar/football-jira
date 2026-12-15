import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { DbMatchdayEligibilityChecker } from "../../../shared/eligibility/matchday-eligibility.ts";

/**
 * Sibling outboxes drained for squad-eligibility signals:
 * injury.*, squad.* and elig.* events can exclude a player
 * from upcoming matchday squads.
 */
export const FOREIGN_OUTBOXES: readonly {
  table: string;
  prefixes: readonly string[];
}[] = [
  { table: "injury_event_outbox", prefixes: ["injury."] },
  { table: "squad_event_outbox", prefixes: ["squad."] },
  { table: "elig_event_outbox", prefixes: ["elig."] },
];

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  payload: unknown;
}

function matchesForeignPrefix(eventType: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => eventType.startsWith(prefix));
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object") {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>;
      }
    } catch {
      /* fall through */
    }
  }
  return {};
}

/**
 * Drains foreign outbox rows once per row via the shared
 * processed_events claim table. An injury/squad/eligibility event
 * is only a TRIGGER to re-evaluate the player: the shared
 * eligibility service decides, from the authoritative records,
 * whether the player must be excluded from pending
 * fixt_matchday_squads rows. A clearance, reinstatement or an
 * unrelated squad event therefore never excludes anyone, and
 * clearing an injury can never hide an active suspension.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
): Promise<{ processed: number; failed: number }> {
  const consumer = "fixture-matchweek-manager:foreign-outbox";
  const eligibility = new DbMatchdayEligibilityChecker(db);
  let processed = 0;
  let failed = 0;

  for (const source of FOREIGN_OUTBOXES) {
    const rows = await db.query<ForeignOutboxRow>(
      `SELECT * FROM ${source.table} t
       WHERE NOT EXISTS (
         SELECT 1 FROM processed_events pe
         WHERE pe.consumer = $1 AND pe.event_id = $2 || ':' || t.id::text
       )
       ORDER BY t.created_at ASC
       LIMIT 50`,
      [consumer, source.table],
    );
    for (const row of rows.rows ?? rows) {
      const eventId = `${source.table}:${String(row.id)}`;
      const claimed = await db.query(
        `INSERT INTO processed_events (consumer, event_id, club_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (consumer, event_id) DO NOTHING
         RETURNING event_id`,
        [consumer, eventId, row.club_id ?? null],
      );
      const claimedRows = claimed.rows ?? claimed;
      if (!claimedRows || claimedRows.length === 0) {
        continue;
      }
      const parsed = asRecord(row.payload);
      const rec = row as unknown as Record<string, unknown>;
      const payload = asRecord(parsed.payload ?? parsed);
      const eventType = String(
        rec.event_type ?? rec.event_name ??
        parsed.eventName ?? parsed.event_type ?? parsed.event_name ?? "",
      );
      if (eventType && !matchesForeignPrefix(eventType, source.prefixes)) {
        continue;
      }
      const clubId = String(row.club_id ?? parsed.clubId ?? payload.clubId ?? "");
      const playerId = String(
        payload.playerId ?? payload.player_id ?? parsed.playerId ?? "",
      );
      if (!clubId || !playerId) {
        continue;
      }
      try {
        const verdict = await eligibility.evaluate(clubId, playerId);
        if (verdict.eligible) {
          processed += 1;
          continue;
        }
        const updated = await db.query(
          `UPDATE fixt_matchday_squads
           SET status = 'excluded', updated_at = now()
           WHERE club_id = $1 AND player_id = $2
             AND status IN ('selected', 'bench')`,
          [clubId, playerId],
        );
        const count = (updated.rows ?? updated).length ??
          Number((updated as { rowCount?: number }).rowCount ?? 0);
        if (count > 0) {
          await db.query(
            `INSERT INTO fixt_audit_logs
               (club_id, actor_id, action, resource_type,
                resource_id, metadata)
             VALUES ($1, NULL, $2, 'matchday_squad', $3, $4::jsonb)`,
            [
              clubId,
              `foreign.${eventType}`,
              playerId,
              JSON.stringify({
                source: source.table,
                event: eventType,
                blockers: verdict.blockers.map((b) => b.code),
              }),
            ],
          );
        }
        processed += 1;
      } catch {
        await db.query(
          `DELETE FROM processed_events WHERE consumer = $1 AND event_id = $2`,
          [consumer, eventId],
        ).catch(() => {});
        failed += 1;
      }
    }
  }

  return { processed, failed };
}
