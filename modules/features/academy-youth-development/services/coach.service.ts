import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  coachNotFound,
  unverifiedCoachQualification,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import {
  createCoachEvent,
} from "../events/index.ts";
import {
  CoachRepository,
  toCoach,
  toQualification,
} from "../repositories/coach.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const COACH_STATUSES = [
  "active",
  "inactive",
  "suspended",
] as const;

export interface CoachListQuery {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateCoachInput {
  firstName: string;
  lastName: string;
  role?: string;
  email?: string;
  phone?: string;
  userId?: string;
}

export interface AddQualificationInput {
  qualificationType: string;
  reference?: string;
  issuedAt?: string;
  expiresAt?: string;
}

export interface UpdateQualificationInput {
  qualificationType?: string;
  reference?: string;
  issuedAt?: string;
  expiresAt?: string;
  verified?: boolean;
  verifiedAt?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "coach",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class CoachService {
  private readonly coaches: CoachRepository;

  constructor(private readonly db: SqlClient) {
    this.coaches = new CoachRepository(db);
  }

  async list(clubId: string, query: CoachListQuery) {
    const { rows, total } = await this.coaches.list(clubId, {
      status: query.status,
      search: query.search,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toCoach),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, coachId: string) {
    const row = await this.coaches.findById(clubId, coachId);
    if (!row) {
      throw coachNotFound(coachId);
    }
    return toCoach(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCoachInput,
    correlationId?: string,
  ) {
    const coach = await this.coaches.create({
      clubId,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      userId: input.userId,
    });

    await new EventOutboxWriter(this.db).append(
      createCoachEvent(
        "created",
        toCoach(coach),
        domainEventMeta(clubId, actorId, coach.id, correlationId),
      ),
    );

    return toCoach(coach);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    coachId: string,
    fields: {
      firstName?: string;
      lastName?: string;
      role?: string;
      email?: string;
      phone?: string;
      status?: string;
    },
  ) {
    const existing = await this.coaches.findById(clubId, coachId);
    if (!existing) {
      throw coachNotFound(coachId);
    }

    if (
      fields.status &&
      !COACH_STATUSES.includes(fields.status as never)
    ) {
      throw new HttpError(400, `Unknown coach status: ${fields.status}`, {
        code: "validation_error",
      });
    }

    const { role: _role, ...persisted } = fields;
    const updated = await this.coaches.update(
      clubId,
      coachId,
      persisted,
    );
    if (!updated) {
      throw coachNotFound(coachId);
    }

    await new EventOutboxWriter(this.db).append(
      createCoachEvent(
        "profileUpdated",
        { coachId, changes: Object.keys(persisted) },
        domainEventMeta(clubId, actorId, coachId),
      ),
    );

    return toCoach(updated);
  }

  async getQualifications(clubId: string, coachId: string) {
    const coach = await this.coaches.findById(clubId, coachId);
    if (!coach) {
      throw coachNotFound(coachId);
    }
    const rows = await this.coaches.listQualifications(
      clubId,
      coachId,
    );
    return rows.map(toQualification);
  }

  async addQualification(
    clubId: string,
    actorId: string | undefined,
    coachId: string,
    input: AddQualificationInput,
    correlationId?: string,
  ) {
    const coach = await this.coaches.findById(clubId, coachId);
    if (!coach) {
      throw coachNotFound(coachId);
    }

    const qualification = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new CoachRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.addQualification({
          clubId,
          coachId,
          qualification: input.qualificationType,
          issuingBody: input.reference,
          issuedAt: input.issuedAt,
          expiresAt: input.expiresAt,
        });

        await outbox.append(
          createCoachEvent(
            "trainingCompleted",
            {
              coachId,
              qualificationId: row.id,
              qualification: row.qualification,
            },
            domainEventMeta(
              clubId,
              actorId,
              coachId,
              correlationId,
            ),
          ),
        );
        return row;
      },
    );

    return toQualification(qualification);
  }

  async updateQualification(
    clubId: string,
    actorId: string | undefined,
    coachId: string,
    qualificationId: string,
    input: UpdateQualificationInput,
  ) {
    const coach = await this.coaches.findById(clubId, coachId);
    if (!coach) {
      throw coachNotFound(coachId);
    }

    const existing = await this.coaches.findQualification(
      clubId,
      coachId,
      qualificationId,
    );
    if (!existing) {
      throw new HttpError(404, "Qualification not found", {
        code: "not_found",
      });
    }

    const fields: Parameters<
      CoachRepository["updateQualification"]
    >[3] = {
      qualification: input.qualificationType,
      issuingBody: input.reference,
      issuedAt: input.issuedAt ?? null,
      expiresAt: input.expiresAt ?? null,
    };

    if (input.verified !== undefined) {
      fields.verified = input.verified;
      fields.verifiedBy = input.verified ? actorId ?? null : null;
      fields.verifiedAt = input.verified
        ? input.verifiedAt ?? new Date().toISOString()
        : null;
    }

    const updated = await this.coaches.updateQualification(
      clubId,
      coachId,
      qualificationId,
      fields,
    );
    if (!updated) {
      throw new HttpError(404, "Qualification not found", {
        code: "not_found",
      });
    }

    if (input.verified === true && !existing.verified) {
      await new EventOutboxWriter(this.db).append(
        createCoachEvent(
          "qualificationVerified",
          { coachId, qualificationId },
          domainEventMeta(clubId, actorId, coachId),
        ),
      );
    }

    return toQualification(updated);
  }

  async requireVerifiedQualification(
    clubId: string,
    coachId: string,
  ) {
    const qualifications = await this.coaches.listQualifications(
      clubId,
      coachId,
    );
    const verified = qualifications.some(
      (q) =>
        q.verified &&
        (!q.expires_at ||
          new Date(String(q.expires_at)).getTime() >=
            Date.now()),
    );
    if (!verified) {
      throw unverifiedCoachQualification({ coachId });
    }
  }

  async getAssignedTeams(clubId: string, coachId: string) {
    const coach = await this.coaches.findById(clubId, coachId);
    if (!coach) {
      throw coachNotFound(coachId);
    }

    const entries = await this.coaches.getAssignedTeams(
      clubId,
      coachId,
    );

    return entries.map(({ assignment, team }) => ({
      assignment: {
        id: assignment.id,
        teamId: assignment.team_id,
        role: assignment.role,
        startedAt:
          assignment.started_at instanceof Date
            ? assignment.started_at.toISOString().slice(0, 10)
            : String(assignment.started_at).slice(0, 10),
        endedAt: assignment.ended_at
          ? assignment.ended_at instanceof Date
            ? assignment.ended_at.toISOString().slice(0, 10)
            : String(assignment.ended_at).slice(0, 10)
          : undefined,
      },
      team: {
        id: team.id,
        name: team.name,
        ageGroup: team.ageGroup,
        category: team.category,
        season: team.season,
        status: team.status,
      },
    }));
  }
}

export async function getCoachService(): Promise<CoachService> {
  return new CoachService(await getDatabaseClient());
}
