import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface CardEventRow {
  id: string;
  club_id: string;
  player_id: string;
  competition: string;
  card_type: string;
  fixture_id: string | null;
  occurred_on: string | Date;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface CardEventListOptions {
  playerId?: string;
  competition?: string;
  cardType?: string;
  page: number;
  limit: number;
}

function isoDate(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toCardEvent(row: CardEventRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    competition: row.competition,
    cardType: row.card_type,
    fixtureId: row.fixture_id ?? undefined,
    occurredOn: isoDate(row.occurred_on) ?? "",
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CardEvent = ReturnType<typeof toCardEvent>;

export class CardEventRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    competition: string;
    cardType: string;
    fixtureId?: string;
    occurredOn: string;
  }): Promise<CardEventRow> {
    const result = await this.db.query<CardEventRow>(
      `INSERT INTO elig_card_events
         (club_id, player_id, competition, card_type, fixture_id, occurred_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.competition,
        input.cardType,
        input.fixtureId ?? null,
        input.occurredOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create card event");
    }
    return row;
  }

  async findById(
    clubId: string,
    cardEventId: string,
  ): Promise<CardEventRow | null> {
    const result = await this.db.query<CardEventRow>(
      `SELECT c.*, p.full_name AS player_name FROM elig_card_events c
       LEFT JOIN squad_players p
             ON p.club_id = c.club_id AND p.id = c.player_id
       WHERE c.club_id = $1 AND c.id = $2`,
      [clubId, cardEventId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CardEventListOptions,
  ): Promise<{ rows: CardEventRow[]; total: number }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("c.player_id = ?", options.playerId);
    }
    if (options.competition) {
      add("c.competition = ?", options.competition);
    }
    if (options.cardType) {
      add("c.card_type = ?", options.cardType);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CardEventRow>(
        `SELECT c.*, p.full_name AS player_name FROM elig_card_events c
         LEFT JOIN squad_players p
             ON p.club_id = c.club_id AND p.id = c.player_id
         WHERE ${where}
         ORDER BY c.occurred_on DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_card_events c
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    cardEventId: string,
    fields: {
      playerId?: string;
      competition?: string;
      cardType?: string;
      fixtureId?: string | null;
      occurredOn?: string;
    },
  ): Promise<CardEventRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, cardEventId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.competition !== undefined) {
      push("competition", fields.competition);
    }
    if (fields.cardType !== undefined) {
      push("card_type", fields.cardType);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.occurredOn !== undefined) {
      push("occurred_on", fields.occurredOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, cardEventId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CardEventRow>(
      `UPDATE elig_card_events
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Yellow-card accumulation for a player inside one competition. */
  async countCardsForPlayer(
    clubId: string,
    playerId: string,
    competition: string,
    cardType: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM elig_card_events
       WHERE club_id = $1 AND player_id = $2
         AND competition = $3 AND card_type = $4`,
      [clubId, playerId, competition, cardType],
    );
    return Number(result.rows[0]?.count ?? 0);
  }
}
