import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  assessmentMissingAssessor,
  assessmentNotFound,
  assessmentTemplateUnavailable,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createAssessmentEvent } from "../events/index.ts";
import {
  AssessmentRepository,
  toAssessment,
  toTemplate,
} from "../repositories/assessment.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const ASSESSMENT_STATUSES = [
  "draft",
  "submitted",
  "reviewed",
  "archived",
] as const;

const ASSESSMENT_TYPES = [
  "scheduled",
  "ad_hoc",
  "trial",
  "review",
] as const;

export interface AssessmentListQuery {
  playerId?: string;
  category?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface CreateAssessmentInput {
  playerId: string;
  category: string;
  type?: string;
  templateId?: string;
  scores?: Record<string, number>;
  observations?: string;
  assessedAt?: string;
}

export interface UpdateAssessmentInput {
  category?: string;
  type?: string;
  scores?: Record<string, number>;
  observations?: string;
  assessedAt?: string;
  status?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "assessment",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function isoDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function averageScore(
  scores: Record<string, number> | undefined,
): number | undefined {
  if (!scores) {
    return undefined;
  }
  const values = Object.values(scores).filter(
    (v) => typeof v === "number" && Number.isFinite(v),
  );
  if (values.length === 0) {
    return undefined;
  }
  return (
    Math.round(
      (values.reduce((a, b) => a + b, 0) / values.length) * 100,
    ) / 100
  );
}

function buildResults(input: {
  category?: string;
  type?: string;
  scores?: Record<string, number>;
  existing?: unknown;
}): Record<string, unknown> {
  const existing =
    input.existing &&
    typeof input.existing === "object" &&
    !Array.isArray(input.existing)
      ? (input.existing as Record<string, unknown>)
      : {};

  const scores =
    input.scores !== undefined
      ? { ...(existing.scores as object), ...input.scores }
      : existing.scores;

  return {
    ...existing,
    ...(input.category !== undefined
      ? { category: input.category }
      : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(scores !== undefined ? { scores } : {}),
  };
}

export class AssessmentService {
  private readonly assessments: AssessmentRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.assessments = new AssessmentRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: AssessmentListQuery) {
    const { rows, total } = await this.assessments.list(clubId, {
      playerId: query.playerId,
      category: query.category,
      status: query.status,
      from: query.from,
      to: query.to,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toAssessment),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async get(clubId: string, assessmentId: string) {
    const row = await this.assessments.findById(clubId, assessmentId);
    if (!row) {
      throw assessmentNotFound(assessmentId);
    }
    return toAssessment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAssessmentInput,
    correlationId?: string,
  ) {
    if (!actorId) {
      throw assessmentMissingAssessor(input.playerId);
    }
    if (
      input.type &&
      !ASSESSMENT_TYPES.includes(input.type as never)
    ) {
      throw new HttpError(400, `Unknown assessment type: ${input.type}`, {
        code: "validation_error",
      });
    }

    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw playerNotFound(input.playerId);
    }

    if (input.templateId) {
      const template = await this.assessments.findTemplate(
        clubId,
        input.templateId,
      );
      if (!template) {
        throw assessmentTemplateUnavailable(input.templateId);
      }
    }

    const results = buildResults({
      category: input.category,
      type: input.type,
      scores: input.scores,
    });

    const assessment = await withTransaction(this.db, async (tx) => {
      const repo = new AssessmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        templateId: input.templateId,
        assessorId: actorId,
        assessmentDate: input.assessedAt ?? isoDateOnly(new Date()),
        overallScore: averageScore(input.scores),
        status: "draft",
        notes: input.observations,
        results,
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        row.id,
        correlationId,
      );
      await outbox.append(
        createAssessmentEvent("created", toAssessment(row), meta),
      );
      return row;
    });

    return toAssessment(assessment);
  }

  async recordCategoryAssessment(
    clubId: string,
    actorId: string | undefined,
    playerId: string,
    category: string,
    input: Omit<CreateAssessmentInput, "playerId" | "category">,
    correlationId?: string,
  ) {
    return this.create(
      clubId,
      actorId,
      { ...input, playerId, category },
      correlationId,
    );
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    assessmentId: string,
    input: UpdateAssessmentInput,
  ) {
    const existing = await this.assessments.findById(
      clubId,
      assessmentId,
    );
    if (!existing) {
      throw assessmentNotFound(assessmentId);
    }

    if (
      input.status &&
      !ASSESSMENT_STATUSES.includes(input.status as never)
    ) {
      throw new HttpError(400, `Unknown assessment status: ${input.status}`, {
        code: "validation_error",
      });
    }
    if (
      input.type &&
      !ASSESSMENT_TYPES.includes(input.type as never)
    ) {
      throw new HttpError(400, `Unknown assessment type: ${input.type}`, {
        code: "validation_error",
      });
    }

    const results =
      input.category !== undefined ||
      input.type !== undefined ||
      input.scores !== undefined
        ? buildResults({
            category: input.category,
            type: input.type,
            scores: input.scores,
            existing: existing.results,
          })
        : undefined;

    const mergedScores = results
      ? ((results as Record<string, unknown>).scores as
          | Record<string, number>
          | undefined)
      : undefined;

    const updated = await this.assessments.update(
      clubId,
      assessmentId,
      {
        assessmentDate: input.assessedAt,
        overallScore:
          mergedScores !== undefined
            ? averageScore(mergedScores)
            : undefined,
        status: input.status,
        notes: input.observations,
        results,
      },
    );
    if (!updated) {
      throw assessmentNotFound(assessmentId);
    }

    const statusChanged =
      input.status !== undefined && input.status !== existing.status;
    await new EventOutboxWriter(this.db).append(
      createAssessmentEvent(
        statusChanged ? "completed" : "created",
        {
          assessmentId,
          playerId: existing.player_id,
          status: updated.status,
          overallScore: updated.overall_score
            ? Number(updated.overall_score)
            : undefined,
        },
        domainEventMeta(clubId, actorId, assessmentId),
      ),
    );

    return toAssessment(updated);
  }

  async getPlayerHistory(clubId: string, playerId: string) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }
    const rows = await this.assessments.getPlayerHistory(
      clubId,
      playerId,
    );
    return rows.map(toAssessment);
  }

  async compare(
    clubId: string,
    query: {
      category?: string;
      from?: string;
      to?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const rows = await this.assessments.compareByPlayer(clubId, {
      category: query.category,
      from: query.from,
      to: query.to,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map((row) => ({
        playerId: row.player_id,
        firstName: row.first_name,
        lastName: row.last_name,
        assessmentCount: Number(row.assessment_count),
        averageScore: row.average_score
          ? Number(row.average_score)
          : undefined,
        latestScore: row.latest_score
          ? Number(row.latest_score)
          : undefined,
        latestDate:
          row.latest_date instanceof Date
            ? row.latest_date.toISOString().slice(0, 10)
            : (row.latest_date ?? undefined),
      })),
      meta: {
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async listTemplates(clubId: string, category?: string) {
    const rows = await this.assessments.listTemplates(
      clubId,
      category,
    );
    return rows.map(toTemplate);
  }

  async createTemplate(
    clubId: string,
    actorId: string | undefined,
    input: {
      name: string;
      category: string;
      fields?: {
        key: string;
        label: string;
        type: string;
      }[];
    },
    correlationId?: string,
  ) {
    const template = await withTransaction(this.db, async (tx) => {
      const repo = new AssessmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const version = await repo.nextTemplateVersion(
        clubId,
        input.name,
      );
      const row = await repo.createTemplate({
        clubId,
        name: input.name,
        category: input.category,
        fields: input.fields ?? [],
        version,
      });

      await outbox.append(
        createAssessmentEvent(
          "templateUpdated",
          { templateId: row.id, name: row.name, category: row.category },
          domainEventMeta(
            clubId,
            actorId,
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toTemplate(template);
  }
}

export async function getAssessmentService(): Promise<AssessmentService> {
  return new AssessmentService(await getDatabaseClient());
}
