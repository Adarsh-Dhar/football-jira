import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  coachNotFound,
  playerNotFound,
  teamNotFound,
} from "../errors/index.ts";
import {
  conflictingTeamAssignment,
  invalidTeamRoster,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createTeamEvent } from "../events/index.ts";
import {
  CoachRepository,
  toCoach,
} from "../repositories/coach.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  TeamRepository,
  toTeam,
  toTeamPlayer,
  toCoachAssignment,
} from "../repositories/team.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const TEAM_STATUSES = [
  "active",
  "inactive",
  "disbanded",
] as const;

export interface TeamListQuery {
  ageGroup?: string;
  category?: string;
  season?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateTeamInput {
  name: string;
  ageGroup: string;
  season?: string;
  category?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateType: string,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType,
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function currentSeason(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  // Football seasons typically run Aug/Jul.
  return month >= 6 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

async function assertAgeGroupExists(
  db: SqlClient,
  ageGroup: string,
): Promise<void> {
  const result = await db.query<{ key: string }>(
    `SELECT key FROM academy_reference_data
     WHERE domain = 'age_group' AND key = $1 AND active
     LIMIT 1`,
    [ageGroup],
  );
  if (!result.rows[0]) {
    throw new HttpError(400, `Unknown age group: ${ageGroup}`, {
      code: "validation_error",
    });
  }
}

function isoDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export class TeamService {
  private readonly teams: TeamRepository;
  private readonly players: PlayerRepository;
  private readonly coaches: CoachRepository;

  constructor(private readonly db: SqlClient) {
    this.teams = new TeamRepository(db);
    this.players = new PlayerRepository(db);
    this.coaches = new CoachRepository(db);
  }

  async list(clubId: string, query: TeamListQuery) {
    const { rows, total } = await this.teams.list(clubId, {
      ageGroup: query.ageGroup,
      category: query.category,
      season: query.season,
      status: query.status,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toTeam),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, teamId: string) {
    const row = await this.teams.findById(clubId, teamId);
    if (!row) {
      throw teamNotFound(teamId);
    }
    return toTeam(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTeamInput,
    correlationId?: string,
  ) {
    await assertAgeGroupExists(this.db, input.ageGroup);

    const team = await this.teams.create({
      clubId,
      name: input.name,
      ageGroup: input.ageGroup,
      category: input.category ?? "academy",
      season: input.season ?? currentSeason(),
    });

    await new EventOutboxWriter(this.db).append(
      createTeamEvent(
        "created",
        toTeam(team),
        domainEventMeta(clubId, actorId, "team", team.id, correlationId),
      ),
    );

    return toTeam(team);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    teamId: string,
    fields: {
      name?: string;
      ageGroup?: string;
      category?: string;
      season?: string;
      status?: string;
    },
  ) {
    const existing = await this.teams.findById(clubId, teamId);
    if (!existing) {
      throw teamNotFound(teamId);
    }

    if (fields.status && !TEAM_STATUSES.includes(fields.status as never)) {
      throw new HttpError(400, `Unknown team status: ${fields.status}`, {
        code: "validation_error",
      });
    }
    if (fields.ageGroup) {
      await assertAgeGroupExists(this.db, fields.ageGroup);
    }

    const updated = await this.teams.update(clubId, teamId, fields);
    if (!updated) {
      throw teamNotFound(teamId);
    }

    await new EventOutboxWriter(this.db).append(
      createTeamEvent(
        "updated",
        { teamId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "team", teamId),
      ),
    );

    return toTeam(updated);
  }

  async assignPlayer(
    clubId: string,
    actorId: string | undefined,
    teamId: string,
    playerId: string,
    jerseyNumber?: number,
    correlationId?: string,
  ) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }
    if (team.status !== "active") {
      throw invalidTeamRoster({
        reason: `Team ${teamId} is ${team.status}`,
      });
    }

    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }
    if (player.status === "withdrawn") {
      throw invalidTeamRoster({
        reason: "Withdrawn players cannot be assigned to a team",
      });
    }

    // Prevent double-booking into two squads of the same
    // season/age group.
    const conflicts = await this.db.query<{ team_id: string }>(
      `SELECT tp.team_id FROM team_players tp
       JOIN academy_teams t ON t.id = tp.team_id
       WHERE tp.club_id = $1 AND tp.player_id = $2
         AND tp.left_at IS NULL AND tp.team_id <> $3
         AND t.season = $4 AND t.age_group = $5
       LIMIT 1`,
      [clubId, playerId, teamId, team.season, team.age_group],
    );
    if (conflicts.rows[0]) {
      throw conflictingTeamAssignment({
        playerId,
        teamId,
        conflictingTeamId: conflicts.rows[0].team_id,
      });
    }

    const membership = await withTransaction(this.db, async (tx) => {
      const repo = new TeamRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.assignPlayer({
        clubId,
        teamId,
        playerId,
        jerseyNumber,
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "team",
        teamId,
        correlationId,
      );
      await outbox.append(
        createTeamEvent(
          "rosterChanged",
          { teamId, playerId, action: "assigned" },
          meta,
        ),
      );
      return row;
    });

    return toTeamPlayer(membership);
  }

  async removePlayer(
    clubId: string,
    actorId: string | undefined,
    teamId: string,
    playerId: string,
    correlationId?: string,
  ) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }

    const removed = await withTransaction(this.db, async (tx) => {
      const repo = new TeamRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const ok = await repo.removePlayer(clubId, teamId, playerId);
      if (!ok) {
        throw invalidTeamRoster({
          reason: "Player is not an active member of this team",
        });
      }

      await outbox.append(
        createTeamEvent(
          "rosterChanged",
          { teamId, playerId, action: "removed" },
          domainEventMeta(
            clubId,
            actorId,
            "team",
            teamId,
            correlationId,
          ),
        ),
      );
      return ok;
    });

    return { removed };
  }

  async assignCoach(
    clubId: string,
    actorId: string | undefined,
    teamId: string,
    coachId: string,
    role?: string,
    correlationId?: string,
  ) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }

    const coach = await this.coaches.findById(clubId, coachId);
    if (!coach) {
      throw coachNotFound(coachId);
    }
    if (coach.status !== "active") {
      throw new HttpError(400, "Coach is not active", {
        code: "validation_error",
      });
    }

    const assignment = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new TeamRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.assignCoach({
          clubId,
          coachId,
          teamId,
          role: role ?? "head_coach",
          startedAt: isoDateOnly(new Date()),
        });

        await outbox.append(
          createTeamEvent(
            "coachAssigned",
            { teamId, coachId, role: row.role },
            domainEventMeta(
              clubId,
              actorId,
              "team",
              teamId,
              correlationId,
            ),
          ),
        );
        return row;
      },
    );

    return toCoachAssignment(assignment);
  }

  async removeCoach(
    clubId: string,
    actorId: string | undefined,
    teamId: string,
    coachId: string,
    correlationId?: string,
  ) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }

    const ended = await withTransaction(this.db, async (tx) => {
      const repo = new TeamRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const ok = await repo.removeCoach(
        clubId,
        teamId,
        coachId,
        isoDateOnly(new Date()),
      );
      if (!ok) {
        throw invalidTeamRoster({
          reason: "Coach is not currently assigned to this team",
        });
      }

      await outbox.append(
        createTeamEvent(
          "coachRemoved",
          { teamId, coachId },
          domainEventMeta(
            clubId,
            actorId,
            "team",
            teamId,
            correlationId,
          ),
        ),
      );
      return ok;
    });

    return { removed: ended };
  }

  async getRoster(clubId: string, teamId: string) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }

    const entries = await this.teams.getRoster(clubId, teamId);

    return entries.map(({ membership, player }) => ({
      membership: toTeamPlayer(membership),
      player: {
        id: player.id,
        firstName: player.firstName,
        lastName: player.lastName,
        dateOfBirth:
          player.dateOfBirth instanceof Date
            ? player.dateOfBirth.toISOString().slice(0, 10)
            : String(player.dateOfBirth).slice(0, 10),
        status: player.status,
      },
    }));
  }

  async getCoaches(clubId: string, teamId: string) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }

    const entries = await this.teams.getCoaches(clubId, teamId);
    return entries.map(({ assignment, coach }) => ({
      assignment: toCoachAssignment(assignment),
      coach: {
        id: coach.id,
        firstName: coach.firstName,
        lastName: coach.lastName,
        email: coach.email ?? undefined,
        status: coach.status,
      },
    }));
  }

  async getTeamHistory(clubId: string, teamId: string) {
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }

    const memberships = await this.teams.getMembershipHistory(
      clubId,
      teamId,
    );

    return memberships.map((row) => ({
      id: row.id,
      playerId: row.player_id,
      jerseyNumber: row.jersey_number ?? undefined,
      role: row.role,
      joinedAt: row.joined_at instanceof Date
        ? row.joined_at.toISOString()
        : String(row.joined_at),
      leftAt:
        row.left_at instanceof Date
          ? row.left_at.toISOString()
          : (row.left_at ?? undefined),
    }));
  }
}

export async function getTeamService(): Promise<TeamService> {
  return new TeamService(await getDatabaseClient());
}
