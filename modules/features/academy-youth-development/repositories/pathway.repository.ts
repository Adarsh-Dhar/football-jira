import { randomUUID } from "node:crypto";

import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface PathwayStage {
  id: string;
  name: string;
  order: number;
  minAge?: number;
  criteria?: string;
}

export interface PathwayRow {
  id: string;
  club_id: string;
  name: string;
  description: string | null;
  stages: PathwayStage[] | string;
  active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PlayerTransitionRow {
  id: string;
  club_id: string;
  player_id: string;
  pathway_id: string | null;
  from_stage: string;
  to_stage: string;
  status: string;
  rationale: string | null;
  recommended_by: string | null;
  approved_by: string | null;
  approved_at: string | Date | null;
  effective_date: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

function parseStages(value: PathwayStage[] | string): PathwayStage[] {
  if (Array.isArray(value)) {
    return value;
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toPathway(row: PathwayRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    description: row.description ?? undefined,
    stages: parseStages(row.stages).sort(
      (a, b) => a.order - b.order,
    ),
    active: row.active,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Pathway = ReturnType<typeof toPathway>;

export function toTransition(row: PlayerTransitionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    pathwayId: row.pathway_id ?? undefined,
    fromStage: row.from_stage,
    toStage: row.to_stage,
    status: row.status,
    rationale: row.rationale ?? undefined,
    recommendedBy: row.recommended_by ?? undefined,
    approvedBy: row.approved_by ?? undefined,
    approvedAt: iso(row.approved_at) ?? undefined,
    effectiveDate: isoDate(row.effective_date) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PlayerTransition = ReturnType<typeof toTransition>;

export class PathwayRepository {
  constructor(private readonly db: SqlClient) {}

  async createPathway(input: {
    clubId: string;
    name: string;
    description?: string;
  }): Promise<PathwayRow> {
    const result = await this.db.query<PathwayRow>(
      `INSERT INTO pathways (club_id, name, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [input.clubId, input.name, input.description ?? null],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create pathway");
    }
    return row;
  }

  async findPathwayById(
    clubId: string,
    pathwayId: string,
  ): Promise<PathwayRow | null> {
    const result = await this.db.query<PathwayRow>(
      `SELECT * FROM pathways
       WHERE club_id = $1 AND id = $2`,
      [clubId, pathwayId],
    );
    return result.rows[0] ?? null;
  }

  async findPathwayByName(
    clubId: string,
    name: string,
  ): Promise<PathwayRow | null> {
    const result = await this.db.query<PathwayRow>(
      `SELECT * FROM pathways
       WHERE club_id = $1 AND name = $2`,
      [clubId, name],
    );
    return result.rows[0] ?? null;
  }

  async listPathways(
    clubId: string,
    options: { page: number; limit: number; activeOnly?: boolean },
  ): Promise<{ rows: PathwayRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.activeOnly) {
      conditions.push("active = true");
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<PathwayRow>(
        `SELECT * FROM pathways
         WHERE ${where}
         ORDER BY name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM pathways
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async updatePathway(
    clubId: string,
    pathwayId: string,
    fields: {
      name?: string;
      description?: string | null;
      active?: boolean;
    },
  ): Promise<PathwayRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, pathwayId];

    const columns: Record<string, string> = {
      name: "name",
      description: "description",
      active: "active",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findPathwayById(clubId, pathwayId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<PathwayRow>(
      `UPDATE pathways
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addStage(
    clubId: string,
    pathwayId: string,
    stage: Omit<PathwayStage, "id">,
  ): Promise<PathwayRow | null> {
    const pathway = await this.findPathwayById(clubId, pathwayId);
    if (!pathway) {
      return null;
    }

    const stages = parseStages(pathway.stages);
    const entry: PathwayStage = { ...stage, id: randomUUID() };
    stages.push(entry);

    const result = await this.db.query<PathwayRow>(
      `UPDATE pathways
       SET stages = $3::jsonb,
           updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [clubId, pathwayId, JSON.stringify(stages)],
    );
    return result.rows[0] ?? null;
  }

  async updateStage(
    clubId: string,
    pathwayId: string,
    stageId: string,
    fields: Partial<Omit<PathwayStage, "id">>,
  ): Promise<PathwayRow | null> {
    const pathway = await this.findPathwayById(clubId, pathwayId);
    if (!pathway) {
      return null;
    }

    const stages = parseStages(pathway.stages);
    const index = stages.findIndex((s) => s.id === stageId);
    if (index === -1) {
      return null;
    }

    const existing = stages[index];
    if (!existing) {
      return null;
    }
    stages[index] = { ...existing, ...fields };

    const result = await this.db.query<PathwayRow>(
      `UPDATE pathways
       SET stages = $3::jsonb,
           updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [clubId, pathwayId, JSON.stringify(stages)],
    );
    return result.rows[0] ?? null;
  }

  async findStageOwner(
    clubId: string,
    stageId: string,
  ): Promise<{ pathway: PathwayRow; stage: PathwayStage } | null> {
    const result = await this.db.query<PathwayRow>(
      `SELECT * FROM pathways
       WHERE club_id = $1 AND active = true`,
      [clubId],
    );

    for (const row of result.rows) {
      const stage = parseStages(row.stages).find(
        (s) => s.id === stageId,
      );
      if (stage) {
        return { pathway: row, stage };
      }
    }
    return null;
  }

  async createTransition(input: {
    clubId: string;
    playerId: string;
    pathwayId?: string;
    fromStage: string;
    toStage: string;
    rationale?: string;
    recommendedBy?: string;
  }): Promise<PlayerTransitionRow> {
    const result = await this.db.query<PlayerTransitionRow>(
      `INSERT INTO player_transitions
         (club_id, player_id, pathway_id, from_stage,
          to_stage, status, rationale, recommended_by)
       VALUES ($1, $2, $3, $4, $5, 'proposed', $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.pathwayId ?? null,
        input.fromStage,
        input.toStage,
        input.rationale ?? null,
        input.recommendedBy ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create transition");
    }
    return row;
  }

  async findTransitionById(
    clubId: string,
    transitionId: string,
  ): Promise<PlayerTransitionRow | null> {
    const result = await this.db.query<PlayerTransitionRow>(
      `SELECT * FROM player_transitions
       WHERE club_id = $1 AND id = $2`,
      [clubId, transitionId],
    );
    return result.rows[0] ?? null;
  }

  async listTransitionsForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<PlayerTransitionRow[]> {
    const result = await this.db.query<PlayerTransitionRow>(
      `SELECT * FROM player_transitions
       WHERE club_id = $1 AND player_id = $2
       ORDER BY created_at DESC`,
      [clubId, playerId],
    );
    return result.rows;
  }

  async listTransitions(
    clubId: string,
    options: {
      playerId?: string;
      status?: string;
      page: number;
      limit: number;
    },
  ): Promise<{ rows: PlayerTransitionRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`player_id = $${params.length}`);
    }
    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<PlayerTransitionRow>(
        `SELECT * FROM player_transitions
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM player_transitions
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async updateTransition(
    clubId: string,
    transitionId: string,
    fields: {
      status?: string;
      approvedBy?: string;
      approvedAt?: string;
      effectiveDate?: string;
      rationale?: string;
    },
  ): Promise<PlayerTransitionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, transitionId];

    const columns: Record<string, string> = {
      status: "status",
      approvedBy: "approved_by",
      approvedAt: "approved_at",
      effectiveDate: "effective_date",
      rationale: "rationale",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "effective_date"
            ? `${column} = $${params.length}::date`
            : column === "approved_at"
              ? `${column} = $${params.length}::timestamptz`
              : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findTransitionById(clubId, transitionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<PlayerTransitionRow>(
      `UPDATE player_transitions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
