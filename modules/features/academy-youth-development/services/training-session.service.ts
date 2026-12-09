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
  trainingSessionCancelled,
  trainingSessionNotFound,
} from "../errors/index.ts";
import {
  conflictingTrainingSchedule,
  invalidCoachAssignment,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  createTrainingEvent,
} from "../events/index.ts";
import { CoachRepository } from "../repositories/coach.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import { TeamRepository } from "../repositories/team.repository.ts";
import {
  TrainingSessionRepository,
  toSession,
} from "../repositories/training-session.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const SESSION_STATUSES = [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
  "postponed",
] as const;

export interface SessionListQuery {
  teamId?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface CreateSessionInput {
  teamId: string;
  title: string;
  scheduledAt: string;
  endsAt?: string;
  location?: string;
  focus?: string;
  coachIds?: string[];
  playerIds?: string[];
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  sessionId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "training_session",
    aggregateId: sessionId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class TrainingSessionService {
  private readonly sessions: TrainingSessionRepository;
  private readonly teams: TeamRepository;
  private readonly coaches: CoachRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.sessions = new TrainingSessionRepository(db);
    this.teams = new TeamRepository(db);
    this.coaches = new CoachRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: SessionListQuery) {
    const { rows, total } = await this.sessions.list(clubId, {
      teamId: query.teamId,
      status: query.status,
      from: query.from,
      to: query.to,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toSession),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, sessionId: string) {
    const row = await this.sessions.findById(clubId, sessionId);
    if (!row) {
      throw trainingSessionNotFound(sessionId);
    }
    return toSession(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSessionInput,
    correlationId?: string,
  ) {
    const team = await this.teams.findById(clubId, input.teamId);
    if (!team) {
      throw teamNotFound(input.teamId);
    }
    if (team.status !== "active") {
      throw new HttpError(400, "Team is not active", {
        code: "validation_error",
      });
    }

    const endsAt =
      input.endsAt ??
      new Date(
        new Date(input.scheduledAt).getTime() + 90 * 60_000,
      ).toISOString();

    if (
      new Date(endsAt).getTime() <=
      new Date(input.scheduledAt).getTime()
    ) {
      throw new HttpError(
        400,
        "Session end must be after its start",
        { code: "validation_error" },
      );
    }

    const conflict = await this.sessions.findConflictingSession({
      clubId,
      teamId: input.teamId,
      startsAt: input.scheduledAt,
      endsAt,
    });
    if (conflict) {
      throw conflictingTrainingSchedule({
        teamId: input.teamId,
        conflictingSessionId: conflict.id,
      });
    }

    const session = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingSessionRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.create({
        clubId,
        teamId: input.teamId,
        title: input.title,
        description: input.focus,
        location: input.location,
        startsAt: input.scheduledAt,
        endsAt,
        createdBy: actorId,
      });

      if (input.coachIds?.length) {
        await this.assertCoachesExist(clubId, tx, input.coachIds);
        await repo.setCoaches({
          clubId,
          sessionId: row.id,
          coachIds: input.coachIds,
        });
      }

      if (input.playerIds?.length) {
        await this.assertPlayersExist(clubId, tx, input.playerIds);
        await repo.addParticipants({
          clubId,
          sessionId: row.id,
          playerIds: input.playerIds,
          invitedBy: actorId,
        });
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        row.id,
        correlationId,
      );
      await outbox.append(
        createTrainingEvent(
          "sessionCreated",
          toSession(row),
          meta,
        ),
      );
      await outbox.append(
        createTrainingEvent(
          "sessionScheduled",
          {
            sessionId: row.id,
            teamId: row.team_id,
            startsAt: row.starts_at,
          },
          meta,
        ),
      );

      return row;
    });

    return toSession(session);
  }

  private async assertCoachesExist(
    clubId: string,
    db: SqlClient,
    coachIds: string[],
  ) {
    const repo = new CoachRepository(db);
    for (const coachId of coachIds) {
      const coach = await repo.findById(clubId, coachId);
      if (!coach) {
        throw coachNotFound(coachId);
      }
      if (coach.status !== "active") {
        throw invalidCoachAssignment({
          reason: "Coach is not active",
          coachId,
        });
      }
    }
  }

  private async assertPlayersExist(
    clubId: string,
    db: SqlClient,
    playerIds: string[],
  ) {
    const repo = new PlayerRepository(db);
    for (const playerId of playerIds) {
      const player = await repo.findById(clubId, playerId);
      if (!player) {
        throw playerNotFound(playerId);
      }
    }
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    sessionId: string,
    fields: {
      teamId?: string;
      title?: string;
      scheduledAt?: string;
      endsAt?: string;
      location?: string;
      focus?: string;
    },
  ) {
    const existing = await this.sessions.findById(clubId, sessionId);
    if (!existing) {
      throw trainingSessionNotFound(sessionId);
    }
    if (existing.status === "cancelled") {
      throw trainingSessionCancelled(sessionId);
    }
    if (existing.status === "completed") {
      throw new HttpError(400, "Completed sessions cannot be edited", {
        code: "validation_error",
      });
    }

    if (fields.teamId) {
      const team = await this.teams.findById(clubId, fields.teamId);
      if (!team) {
        throw teamNotFound(fields.teamId);
      }
    }

    const startsAt = fields.scheduledAt ??
      (existing.starts_at instanceof Date
        ? existing.starts_at.toISOString()
        : String(existing.starts_at));
    const endsAt = fields.endsAt ??
      (existing.ends_at instanceof Date
        ? existing.ends_at.toISOString()
        : String(existing.ends_at));

    if (
      new Date(endsAt).getTime() <= new Date(startsAt).getTime()
    ) {
      throw new HttpError(
        400,
        "Session end must be after its start",
        { code: "validation_error" },
      );
    }

    const timeChanged =
      fields.scheduledAt !== undefined ||
      fields.endsAt !== undefined ||
      fields.teamId !== undefined;

    if (timeChanged) {
      const conflict = await this.sessions.findConflictingSession({
        clubId,
        teamId: fields.teamId ?? existing.team_id ?? undefined,
        startsAt,
        endsAt,
        excludeId: sessionId,
      });
      if (conflict) {
        throw conflictingTrainingSchedule({
          sessionId,
          conflictingSessionId: conflict.id,
        });
      }
    }

    const updated = await this.sessions.update(clubId, sessionId, {
      teamId: fields.teamId,
      title: fields.title,
      location: fields.location,
      description: fields.focus,
      startsAt: fields.scheduledAt,
      endsAt: fields.endsAt,
    });
    if (!updated) {
      throw trainingSessionNotFound(sessionId);
    }

    const rescheduled =
      fields.scheduledAt !== undefined &&
      new Date(fields.scheduledAt).getTime() !==
        new Date(startsAt).getTime();

    await new EventOutboxWriter(this.db).append(
      createTrainingEvent(
        rescheduled ? "sessionRescheduled" : "sessionScheduled",
        {
          sessionId,
          changes: Object.keys(fields),
          startsAt: updated.starts_at,
        },
        domainEventMeta(clubId, actorId, sessionId),
      ),
    );

    return toSession(updated);
  }

  async cancel(
    clubId: string,
    actorId: string | undefined,
    sessionId: string,
    reason?: string,
    correlationId?: string,
  ) {
    const existing = await this.sessions.findById(clubId, sessionId);
    if (!existing) {
      throw trainingSessionNotFound(sessionId);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingSessionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.cancel(clubId, sessionId, reason);
      if (!row) {
        throw trainingSessionCancelled(sessionId);
      }

      await outbox.append(
        createTrainingEvent(
          "sessionCancelled",
          { sessionId, reason },
          domainEventMeta(
            clubId,
            actorId,
            sessionId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSession(updated);
  }

  async assignCoaches(
    clubId: string,
    actorId: string | undefined,
    sessionId: string,
    coachIds: string[],
  ) {
    const session = await this.sessions.findById(clubId, sessionId);
    if (!session) {
      throw trainingSessionNotFound(sessionId);
    }
    if (session.status === "cancelled") {
      throw trainingSessionCancelled(sessionId);
    }

    await withTransaction(this.db, async (tx) => {
      await this.assertCoachesExist(clubId, tx, coachIds);
      await new TrainingSessionRepository(tx).setCoaches({
        clubId,
        sessionId,
        coachIds,
      });
    });

    const coaches = await this.sessions.getCoaches(clubId, sessionId);
    return coaches;
  }

  async getParticipants(clubId: string, sessionId: string) {
    const session = await this.sessions.findById(clubId, sessionId);
    if (!session) {
      throw trainingSessionNotFound(sessionId);
    }

    const entries = await this.sessions.getParticipants(
      clubId,
      sessionId,
    );
    const coaches = await this.sessions.getCoaches(clubId, sessionId);

    return {
      players: entries.map(({ participant, player }) => ({
        participantId: participant.id,
        playerId: player.id,
        firstName: player.firstName,
        lastName: player.lastName,
        status: player.status,
        invitedAt:
          participant.created_at instanceof Date
            ? participant.created_at.toISOString()
            : String(participant.created_at),
      })),
      coaches,
    };
  }

  async complete(
    clubId: string,
    actorId: string | undefined,
    sessionId: string,
    correlationId?: string,
  ) {
    const existing = await this.sessions.findById(clubId, sessionId);
    if (!existing) {
      throw trainingSessionNotFound(sessionId);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrainingSessionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.complete(clubId, sessionId);
      if (!row) {
        throw new HttpError(
          400,
          "Only scheduled or postponed sessions can be completed",
          { code: "validation_error" },
        );
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        sessionId,
        correlationId,
      );
      await outbox.append(
        createTrainingEvent("sessionStarted", {
          sessionId,
          completed: true,
        }, meta),
      );
      await outbox.append(
        createTrainingEvent("sessionCompleted", {
          sessionId,
          teamId: row.team_id,
        }, meta),
      );
      return row;
    });

    return toSession(updated);
  }
}

export async function getTrainingSessionService(): Promise<TrainingSessionService> {
  return new TrainingSessionService(await getDatabaseClient());
}
