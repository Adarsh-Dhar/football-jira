import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BirthdaysRow {
  id: string;
  club_id: string;
  person_name: string;
  birthday: string;
  person_id: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BirthdaysListOptions {
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toBirthdays(row: BirthdaysRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    personName: row.person_name ?? undefined,
    birthday: row.birthday ?? undefined,
    personId: row.person_id ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Birthdays = ReturnType<typeof toBirthdays>;

export class BirthdaysRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    personName: string;
    birthday: string;
    personId?: string;
  }): Promise<BirthdaysRow> {
    const result = await this.db.query<BirthdaysRow>(
      `INSERT INTO culture_birthdays
         (club_id, person_name, birthday, person_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.personName,
        input.birthday,
        input.personId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create birthdays record");
    }
    return row;
  }

  async findById(
    clubId: string,
    birthdaysId: string,
  ): Promise<BirthdaysRow | null> {
    const result = await this.db.query<BirthdaysRow>(
      `SELECT * FROM culture_birthdays
       WHERE club_id = $1 AND id = $2`,
      [clubId, birthdaysId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BirthdaysListOptions,
  ): Promise<{ rows: BirthdaysRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<BirthdaysRow>(
        `SELECT r.* FROM culture_birthdays r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_birthdays r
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
    birthdaysId: string,
    fields: {
      personName?: string;
      birthday?: string;
      personId?: string;
    },
  ): Promise<BirthdaysRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, birthdaysId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.personName !== undefined) {
      push("person_name", fields.personName);
    }
    if (fields.birthday !== undefined) {
      push("birthday", fields.birthday);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }

    if (sets.length === 0) {
      return this.findById(clubId, birthdaysId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BirthdaysRow>(
      `UPDATE culture_birthdays
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
