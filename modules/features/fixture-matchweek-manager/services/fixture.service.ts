import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CompetitionRepository,
} from "../repositories/competition.repository.ts";
import {
  FixtureRepository,
  toFixture,
} from "../repositories/fixture.repository.ts";
import {
  KickoffChangeRepository,
} from "../repositories/kickoff-change.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  competitionNotFound,
  fixtureNotFound,
  fixtureInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFixtureEvent } from "../events/index.ts";
import {
  FIXTURE_STATUSES,
  canTransitionFixture,
  domainEventMeta,
  paginatedResult,
  sameInstant,
} from "../utils/index.ts";

export interface FixtureListQuery {
  status?: string;
  competitionId?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateFixtureInput {
  competitionId?: string;
  opponent: string;
  kickoffAt: string;
  venue?: string;
  homeAway?: string;
}

export interface UpdateFixtureInput {
  competitionId?: string;
  opponent?: string;
  kickoffAt?: string;
  venue?: string;
  homeAway?: string;
  status?: string;
}

export class FixtureService {
  private readonly fixtures: FixtureRepository;
  private readonly competitions: CompetitionRepository;
  private readonly kickoffChanges: KickoffChangeRepository;

  constructor(private readonly db: SqlClient) {
    this.fixtures = new FixtureRepository(db);
    this.competitions = new CompetitionRepository(db);
    this.kickoffChanges = new KickoffChangeRepository(db);
  }

  async list(clubId: string, query: FixtureListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FIXTURE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown fixture status: ${query.status}`);
    }

    const { rows, total } = await this.fixtures.list(clubId, {
      status: query.status,
      competitionId: query.competitionId,
      from: query.from,
      to: query.to,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFixture), total, page, limit);
  }

  async get(clubId: string, fixtureId: string) {
    const row = await this.fixtures.findById(clubId, fixtureId);
    if (!row) {
      throw fixtureNotFound(fixtureId);
    }
    return toFixture(row);
  }

  private async assertCompetition(
    clubId: string,
    competitionId: string,
  ) {
    const competition = await this.competitions.findById(
      clubId,
      competitionId,
    );
    if (!competition) {
      throw competitionNotFound(competitionId);
    }
    if (competition.status !== "active") {
      throw invalidInput(
        `Competition ${competitionId} is ${competition.status}`,
      );
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFixtureInput,
    correlationId?: string,
  ) {
    if (input.competitionId) {
      await this.assertCompetition(clubId, input.competitionId);
    }

    const fixture = await withTransaction(this.db, async (tx) => {
      const repo = new FixtureRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        competitionId: input.competitionId,
        opponent: input.opponent,
        kickoffAt: input.kickoffAt,
        venue: input.venue,
        homeAway: input.homeAway,
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "fixture",
        row.id,
        correlationId,
      );
      await outbox.append(
        createFixtureEvent("created", toFixture(row), meta),
      );
      await outbox.append(
        createFixtureEvent("scheduled", toFixture(row), meta),
      );
      return row;
    });

    return toFixture(fixture);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    fixtureId: string,
    fields: UpdateFixtureInput,
    correlationId?: string,
  ) {
    const existing = await this.fixtures.findById(clubId, fixtureId);
    if (!existing) {
      throw fixtureNotFound(fixtureId);
    }

    const targetStatus = fields.status ?? existing.status;
    const kickoffChanged =
      fields.kickoffAt !== undefined &&
      !sameInstant(fields.kickoffAt, existing.kickoff_at);

    // Terminal fixtures cannot be modified at all.
    if (existing.status === "played" || existing.status === "cancelled") {
      throw fixtureInvalidStatus({
        reason: `Fixture ${fixtureId} is ${existing.status}`,
      });
    }

    // Status transitions follow the fixture lifecycle.
    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!FIXTURE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown fixture status: ${fields.status}`);
      }
      if (!canTransitionFixture(existing.status, fields.status)) {
        throw fixtureInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    if (fields.competitionId) {
      await this.assertCompetition(clubId, fields.competitionId);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FixtureRepository(tx);
      const changesRepo = new KickoffChangeRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, fixtureId, {
        competitionId: fields.competitionId,
        opponent: fields.opponent,
        kickoffAt: fields.kickoffAt,
        venue: fields.venue,
        homeAway: fields.homeAway,
        status: fields.status,
      });
      if (!row) {
        throw fixtureNotFound(fixtureId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "fixture",
        fixtureId,
        correlationId,
      );
      const mapped = toFixture(row);

      // A kickoff change on a live fixture is recorded as a
      // confirmed kickoff change so travel/nutrition/media/kit
      // consumers see a single audit trail.
      if (kickoffChanged && fields.kickoffAt) {
        const change = await changesRepo.create({
          clubId,
          fixtureId,
          previousKickoff:
            existing.kickoff_at instanceof Date
              ? existing.kickoff_at.toISOString()
              : String(existing.kickoff_at),
          newKickoff: fields.kickoffAt,
          reason: "Fixture rescheduled",
        });
        await changesRepo.update(clubId, change.id, {
          status: "confirmed",
        });

        await outbox.append(
          createFixtureEvent(
            "rescheduled",
            {
              fixture: mapped,
              previousKickoff: existing.kickoff_at,
              newKickoff: fields.kickoffAt,
            },
            meta,
          ),
        );
      }

      if (fields.status && fields.status !== existing.status) {
        const eventKey =
          fields.status === "postponed"
            ? "postponed"
            : fields.status === "scheduled"
              ? "reinstated"
              : fields.status === "played"
                ? "played"
                : "cancelled";
        await outbox.append(
          createFixtureEvent(eventKey, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else if (!kickoffChanged) {
        await outbox.append(
          createFixtureEvent(
            "updated",
            { fixtureId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toFixture(updated);
  }
}

export async function getFixtureService(): Promise<FixtureService> {
  return new FixtureService(await getDatabaseClient());
}
