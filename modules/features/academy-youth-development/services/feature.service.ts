import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import { playerNotFound, teamNotFound } from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createDomainEvent } from "../events/event.types.ts";
import type { AcademyEventName } from "../events/event-names.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import { TeamRepository } from "../repositories/team.repository.ts";
import {
  EducationRepository,
  FixtureRepository,
  PlacementRepository,
  ScholarshipRepository,
  toCommitment,
  toFixture,
  toPlacement,
  toScholarship,
} from "../repositories/feature.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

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

function emit(
  eventName: AcademyEventName,
  payload: unknown,
  meta: ReturnType<typeof domainEventMeta>,
) {
  return createDomainEvent(eventName, payload, meta);
}

function paged<T>(
  rows: T[],
  total: number,
  page: number,
  limit: number,
) {
  return {
    data: rows,
    meta: { total, page, limit },
  };
}

function assertPlayer(player: unknown, playerId: string) {
  if (!player) {
    throw playerNotFound(playerId);
  }
}

// ---------------------------------------------------------------------------
// Education commitments
// ---------------------------------------------------------------------------

const COMMITMENT_TRANSITIONS: Record<
  string,
  readonly string[]
> = {
  active: ["completed", "withdrawn"],
  completed: [],
  withdrawn: ["active"],
};

export interface CommitmentListQuery {
  playerId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CreateCommitmentInput {
  playerId: string;
  institutionName: string;
  level?: string;
  enrollmentStatus?: string;
  studyHoursPerWeek?: number;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

export class EducationService {
  private readonly commitments: EducationRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.commitments = new EducationRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: CommitmentListQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.commitments.list(clubId, {
      playerId: query.playerId,
      status: query.status,
      page,
      limit,
    });
    return paged(rows.map(toCommitment), total, page, limit);
  }

  async get(clubId: string, id: string) {
    const row = await this.commitments.findById(clubId, id);
    if (!row) {
      throw new HttpError(404, "Education commitment not found", {
        code: "not_found",
        details: { commitmentId: id },
      });
    }
    return toCommitment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCommitmentInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(
      clubId,
      input.playerId,
    );
    assertPlayer(player, input.playerId);

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new EducationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const created = await repo.create({
        ...input,
        clubId,
        createdBy: actorId,
      });
      await outbox.append(
        emit(
          "academy.education.commitment_created",
          toCommitment(created),
          domainEventMeta(
            clubId,
            actorId,
            "education_commitment",
            created.id,
            correlationId,
          ),
        ),
      );
      return created;
    });
    return toCommitment(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    id: string,
    fields: Partial<Omit<CreateCommitmentInput, "playerId">> & {
      status?: string;
    },
  ) {
    const existing = await this.commitments.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Education commitment not found", {
        code: "not_found",
        details: { commitmentId: id },
      });
    }
    if (
      fields.status &&
      !(COMMITMENT_TRANSITIONS[existing.status] ?? []).includes(
        fields.status,
      )
    ) {
      throw new HttpError(
        400,
        `Cannot move commitment from '${existing.status}' to '${fields.status}'`,
        { code: "validation_error" },
      );
    }

    const updated = await this.commitments.update(
      clubId,
      id,
      fields as Record<string, unknown>,
    );
    if (!updated) {
      throw new HttpError(404, "Education commitment not found", {
        code: "not_found",
        details: { commitmentId: id },
      });
    }

    const eventName =
      fields.status === "completed"
        ? "academy.education.commitment_completed"
        : fields.status === "withdrawn"
          ? "academy.education.commitment_withdrawn"
          : "academy.education.commitment_updated";

    await new EventOutboxWriter(this.db).append(
      emit(
        eventName,
        toCommitment(updated),
        domainEventMeta(
          clubId,
          actorId,
          "education_commitment",
          id,
        ),
      ),
    );
    return toCommitment(updated);
  }
}

// ---------------------------------------------------------------------------
// Scholarships
// ---------------------------------------------------------------------------

const SCHOLARSHIP_DECISABLE = [
  "applied",
  "under_review",
] as const;

const SCHOLARSHIP_TRANSITIONS: Record<string, readonly string[]> = {
  applied: ["under_review", "awarded", "rejected", "withdrawn"],
  under_review: ["awarded", "rejected", "withdrawn"],
  awarded: ["renewed", "expired", "withdrawn"],
  rejected: [],
  renewed: ["expired", "withdrawn"],
  expired: [],
  withdrawn: [],
};

export interface ScholarshipListQuery {
  playerId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CreateScholarshipInput {
  playerId: string;
  name: string;
  description?: string;
  amount?: number;
  currency?: string;
  periodStart?: string;
  periodEnd?: string;
  notes?: string;
}

export class ScholarshipService {
  private readonly scholarships: ScholarshipRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.scholarships = new ScholarshipRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: ScholarshipListQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.scholarships.list(clubId, {
      playerId: query.playerId,
      status: query.status,
      page,
      limit,
    });
    return paged(rows.map(toScholarship), total, page, limit);
  }

  async get(clubId: string, id: string) {
    const row = await this.scholarships.findById(clubId, id);
    if (!row) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }
    return toScholarship(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScholarshipInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(
      clubId,
      input.playerId,
    );
    assertPlayer(player, input.playerId);

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new ScholarshipRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const created = await repo.create({
        ...input,
        clubId,
      });
      await outbox.append(
        emit(
          "academy.scholarship.applied",
          toScholarship(created),
          domainEventMeta(
            clubId,
            actorId,
            "scholarship",
            created.id,
            correlationId,
          ),
        ),
      );
      return created;
    });
    return toScholarship(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    id: string,
    fields: Partial<Omit<CreateScholarshipInput, "playerId">> & {
      status?: string;
    },
  ) {
    const existing = await this.scholarships.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }
    if (
      fields.status &&
      !(SCHOLARSHIP_TRANSITIONS[existing.status] ?? []).includes(
        fields.status,
      )
    ) {
      throw new HttpError(
        400,
        `Cannot move scholarship from '${existing.status}' to '${fields.status}'`,
        { code: "validation_error" },
      );
    }

    const updated = await this.scholarships.update(
      clubId,
      id,
      fields as Record<string, unknown>,
    );
    if (!updated) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }

    const eventName =
      fields.status === "awarded"
        ? "academy.scholarship.awarded"
        : fields.status === "rejected"
          ? "academy.scholarship.rejected"
          : fields.status === "under_review"
            ? "academy.scholarship.under_review"
            : fields.status === "withdrawn"
              ? "academy.scholarship.withdrawn"
              : fields.status === "renewed"
                ? "academy.scholarship.renewed"
                : "academy.scholarship.applied";

    await new EventOutboxWriter(this.db).append(
      emit(
        eventName,
        toScholarship(updated),
        domainEventMeta(
          clubId,
          actorId,
          "scholarship",
          id,
        ),
      ),
    );
    return toScholarship(updated);
  }

  async decide(
    clubId: string,
    actorId: string | undefined,
    id: string,
    decision: "awarded" | "rejected" | "withdrawn",
    notes?: string,
    correlationId?: string,
  ) {
    const existing = await this.scholarships.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }
    if (
      !(SCHOLARSHIP_TRANSITIONS[existing.status] ?? []).includes(
        decision,
      )
    ) {
      throw new HttpError(
        400,
        `Cannot '${decision}' a scholarship in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }

    const fields: Record<string, unknown> = {
      status: decision,
      notes: notes ?? existing.notes ?? undefined,
    };
    if (decision === "awarded") {
      fields.awardedBy = actorId ?? null;
      fields.awardedAt = new Date().toISOString();
    }

    const updated = await this.scholarships.update(
      clubId,
      id,
      fields,
    );
    if (!updated) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }

    const eventName =
      decision === "awarded"
        ? "academy.scholarship.awarded"
        : decision === "rejected"
          ? "academy.scholarship.rejected"
          : "academy.scholarship.withdrawn";

    await withTransaction(this.db, async (tx) => {
      await new EventOutboxWriter(tx).append(
        emit(
          eventName,
          toScholarship(updated),
          domainEventMeta(
            clubId,
            actorId,
            "scholarship",
            id,
            correlationId,
          ),
        ),
      );
    });
    return toScholarship(updated);
  }

  async renew(
    clubId: string,
    actorId: string | undefined,
    id: string,
    correlationId?: string,
  ) {
    const existing = await this.scholarships.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }
    if (existing.status !== "awarded") {
      throw new HttpError(
        400,
        "Only awarded scholarships can be renewed",
        { code: "validation_error" },
      );
    }

    const updated = await this.scholarships.update(clubId, id, {
      status: "renewed",
      awardedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new HttpError(404, "Scholarship not found", {
        code: "not_found",
        details: { scholarshipId: id },
      });
    }

    await new EventOutboxWriter(this.db).append(
      emit(
        "academy.scholarship.renewed",
        toScholarship(updated),
        domainEventMeta(
          clubId,
          actorId,
          "scholarship",
          id,
          correlationId,
        ),
      ),
    );
    return toScholarship(updated);
  }
}

// ---------------------------------------------------------------------------
// Loan / development placements
// ---------------------------------------------------------------------------

const PLACEMENT_TRANSITIONS: Record<string, readonly string[]> = {
  proposed: ["approved", "rejected"],
  approved: ["active", "terminated", "rejected"],
  active: ["completed", "terminated"],
  completed: [],
  terminated: [],
  rejected: [],
};

export interface PlacementListQuery {
  playerId?: string;
  status?: string;
  placementType?: string;
  page?: number;
  limit?: number;
}

export interface CreatePlacementInput {
  playerId: string;
  placementType: string;
  hostOrganization: string;
  hostTeamName?: string;
  startDate: string;
  endDate?: string;
  objective?: string;
}

export class PlacementService {
  private readonly placements: PlacementRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.placements = new PlacementRepository(db);
    this.players = new PlayerRepository(db);
  }

  async list(clubId: string, query: PlacementListQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.placements.list(clubId, {
      playerId: query.playerId,
      status: query.status,
      placementType: query.placementType,
      page,
      limit,
    });
    return paged(rows.map(toPlacement), total, page, limit);
  }

  async get(clubId: string, id: string) {
    const row = await this.placements.findById(clubId, id);
    if (!row) {
      throw new HttpError(404, "Placement not found", {
        code: "not_found",
        details: { placementId: id },
      });
    }
    return toPlacement(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePlacementInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(
      clubId,
      input.playerId,
    );
    assertPlayer(player, input.playerId);
    if (input.endDate && input.endDate < input.startDate) {
      throw new HttpError(
        400,
        "End date must be on or after start date",
        { code: "validation_error" },
      );
    }

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new PlacementRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const created = await repo.create({
        ...input,
        clubId,
        createdBy: actorId,
      });
      await outbox.append(
        emit(
          "academy.placement.proposed",
          toPlacement(created),
          domainEventMeta(
            clubId,
            actorId,
            "player_placement",
            created.id,
            correlationId,
          ),
        ),
      );
      return created;
    });
    return toPlacement(row);
  }

  async update(
    clubId: string,
    id: string,
    fields: Partial<Omit<CreatePlacementInput, "playerId">>,
  ) {
    const existing = await this.placements.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Placement not found", {
        code: "not_found",
        details: { placementId: id },
      });
    }
    if (!["proposed", "rejected"].includes(existing.status)) {
      throw new HttpError(
        400,
        "Only proposed or rejected placements can be edited",
        { code: "validation_error" },
      );
    }

    const updated = await this.placements.update(
      clubId,
      id,
      fields as Record<string, unknown>,
    );
    if (!updated) {
      throw new HttpError(404, "Placement not found", {
        code: "not_found",
        details: { placementId: id },
      });
    }
    return toPlacement(updated);
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    id: string,
    toStatus: string,
    eventName: AcademyEventName,
    extra: Record<string, unknown> = {},
    correlationId?: string,
  ) {
    const existing = await this.placements.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Placement not found", {
        code: "not_found",
        details: { placementId: id },
      });
    }
    if (
      !(PLACEMENT_TRANSITIONS[existing.status] ?? []).includes(
        toStatus,
      )
    ) {
      throw new HttpError(
        400,
        `Cannot move placement from '${existing.status}' to '${toStatus}'`,
        { code: "validation_error" },
      );
    }

    const fields: Record<string, unknown> = {
      status: toStatus,
      ...extra,
    };
    if (toStatus === "approved") {
      fields.approvedBy = actorId ?? null;
      fields.approvedAt = new Date().toISOString();
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PlacementRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, id, fields);
      if (!row) {
        throw new HttpError(404, "Placement not found", {
          code: "not_found",
          details: { placementId: id },
        });
      }
      await outbox.append(
        emit(
          eventName,
          toPlacement(row),
          domainEventMeta(
            clubId,
            actorId,
            "player_placement",
            id,
            correlationId,
          ),
        ),
      );
      return row;
    });
    return toPlacement(updated);
  }

  approve(
    clubId: string,
    actorId: string | undefined,
    id: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      id,
      "approved",
      "academy.placement.approved",
      {},
      correlationId,
    );
  }

  reject(
    clubId: string,
    actorId: string | undefined,
    id: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      id,
      "rejected",
      "academy.placement.rejected",
      {},
      correlationId,
    );
  }

  activate(
    clubId: string,
    actorId: string | undefined,
    id: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      id,
      "active",
      "academy.placement.activated",
      {},
      correlationId,
    );
  }

  complete(
    clubId: string,
    actorId: string | undefined,
    id: string,
    outcome?: { outcome?: string; notes?: string },
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      id,
      "completed",
      "academy.placement.completed",
      {
        outcome: outcome?.outcome ?? outcome?.notes,
      },
      correlationId,
    );
  }

  terminate(
    clubId: string,
    actorId: string | undefined,
    id: string,
    reason?: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      id,
      "terminated",
      "academy.placement.terminated",
      { outcome: reason },
      correlationId,
    );
  }
}

// ---------------------------------------------------------------------------
// Match fixtures
// ---------------------------------------------------------------------------

const FIXTURE_TRANSITIONS: Record<string, readonly string[]> = {
  scheduled: ["postponed", "played", "cancelled", "walkover"],
  postponed: ["scheduled", "played", "cancelled", "walkover"],
  played: [],
  cancelled: [],
  walkover: [],
};

export interface FixtureListQuery {
  teamId?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface CreateFixtureInput {
  teamId?: string;
  competition?: string;
  round?: string;
  opponentName?: string;
  opponentTeamId?: string;
  isHome?: boolean;
  scheduledAt: string;
  venue?: string;
  notes?: string;
}

export class FixtureService {
  private readonly fixtures: FixtureRepository;
  private readonly teams: TeamRepository;

  constructor(private readonly db: SqlClient) {
    this.fixtures = new FixtureRepository(db);
    this.teams = new TeamRepository(db);
  }

  private async assertTeam(clubId: string, teamId?: string) {
    if (!teamId) {
      return;
    }
    const team = await this.teams.findById(clubId, teamId);
    if (!team) {
      throw teamNotFound(teamId);
    }
  }

  async list(clubId: string, query: FixtureListQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.fixtures.list(clubId, {
      teamId: query.teamId,
      status: query.status,
      from: query.from,
      to: query.to,
      page,
      limit,
    });
    return paged(rows.map(toFixture), total, page, limit);
  }

  async get(clubId: string, id: string) {
    const row = await this.fixtures.findById(clubId, id);
    if (!row) {
      throw new HttpError(404, "Fixture not found", {
        code: "not_found",
        details: { fixtureId: id },
      });
    }
    return toFixture(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFixtureInput,
    correlationId?: string,
  ) {
    await this.assertTeam(clubId, input.teamId);
    await this.assertTeam(clubId, input.opponentTeamId);

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new FixtureRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const created = await repo.create({
        ...input,
        clubId,
        createdBy: actorId,
      });
      await outbox.append(
        emit(
          "academy.fixture.scheduled",
          toFixture(created),
          domainEventMeta(
            clubId,
            actorId,
            "fixture",
            created.id,
            correlationId,
          ),
        ),
      );
      return created;
    });
    return toFixture(row);
  }

  async update(
    clubId: string,
    id: string,
    fields: Partial<CreateFixtureInput>,
  ) {
    const existing = await this.fixtures.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Fixture not found", {
        code: "not_found",
        details: { fixtureId: id },
      });
    }
    if (["played", "cancelled", "walkover"].includes(existing.status)) {
      throw new HttpError(
        400,
        `Cannot edit a fixture in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }
    await this.assertTeam(clubId, fields.teamId);
    await this.assertTeam(clubId, fields.opponentTeamId);

    const updated = await this.fixtures.update(
      clubId,
      id,
      fields as Record<string, unknown>,
    );
    if (!updated) {
      throw new HttpError(404, "Fixture not found", {
        code: "not_found",
        details: { fixtureId: id },
      });
    }
    return toFixture(updated);
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    id: string,
    toStatus: string,
    eventName: AcademyEventName,
    extra: Record<string, unknown> = {},
    correlationId?: string,
  ) {
    const existing = await this.fixtures.findById(clubId, id);
    if (!existing) {
      throw new HttpError(404, "Fixture not found", {
        code: "not_found",
        details: { fixtureId: id },
      });
    }
    if (
      !(FIXTURE_TRANSITIONS[existing.status] ?? []).includes(
        toStatus,
      )
    ) {
      throw new HttpError(
        400,
        `Cannot move fixture from '${existing.status}' to '${toStatus}'`,
        { code: "validation_error" },
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FixtureRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, id, {
        status: toStatus,
        ...extra,
      });
      if (!row) {
        throw new HttpError(404, "Fixture not found", {
          code: "not_found",
          details: { fixtureId: id },
        });
      }
      await outbox.append(
        emit(
          eventName,
          toFixture(row),
          domainEventMeta(
            clubId,
            actorId,
            "fixture",
            id,
            correlationId,
          ),
        ),
      );
      return row;
    });
    return toFixture(updated);
  }

  postpone(
    clubId: string,
    actorId: string | undefined,
    id: string,
    input: { scheduledAt?: string; reason?: string },
    correlationId?: string,
  ) {
    const extra: Record<string, unknown> = {};
    if (input.scheduledAt) {
      extra.scheduledAt = input.scheduledAt;
    }
    if (input.reason) {
      extra.notes = input.reason;
    }
    return this.transition(
      clubId,
      actorId,
      id,
      "postponed",
      "academy.fixture.postponed",
      extra,
      correlationId,
    );
  }

  reschedule(
    clubId: string,
    actorId: string | undefined,
    id: string,
    scheduledAt: string,
    correlationId?: string,
  ) {
    if (!scheduledAt) {
      throw new HttpError(400, "scheduledAt is required", {
        code: "validation_error",
      });
    }
    return this.transition(
      clubId,
      actorId,
      id,
      "scheduled",
      "academy.fixture.rescheduled",
      { scheduledAt },
      correlationId,
    );
  }

  cancel(
    clubId: string,
    actorId: string | undefined,
    id: string,
    reason?: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      id,
      "cancelled",
      "academy.fixture.cancelled",
      { notes: reason },
      correlationId,
    );
  }

  recordResult(
    clubId: string,
    actorId: string | undefined,
    id: string,
    input: {
      homeScore: number;
      awayScore: number;
      notes?: string;
    },
    correlationId?: string,
  ) {
    const extra: Record<string, unknown> = {
      homeScore: input.homeScore,
      awayScore: input.awayScore,
    };
    if (input.notes) {
      extra.notes = input.notes;
    }
    return this.transition(
      clubId,
      actorId,
      id,
      "played",
      "academy.fixture.result_recorded",
      extra,
      correlationId,
    );
  }
}

// ---------------------------------------------------------------------------
// factories
// ---------------------------------------------------------------------------

export async function getEducationService(): Promise<EducationService> {
  return new EducationService(await getDatabaseClient());
}

export async function getScholarshipService(): Promise<ScholarshipService> {
  return new ScholarshipService(await getDatabaseClient());
}

export async function getPlacementService(): Promise<PlacementService> {
  return new PlacementService(await getDatabaseClient());
}

export async function getFixtureService(): Promise<FixtureService> {
  return new FixtureService(await getDatabaseClient());
}
