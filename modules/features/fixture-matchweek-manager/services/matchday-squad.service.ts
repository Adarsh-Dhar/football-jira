import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FixtureRepository,
} from "../repositories/fixture.repository.ts";
import {
  MatchdaySquadRepository,
  toMatchdaySquad,
} from "../repositories/matchday-squad.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fixtureNotFound,
  matchdaySquadNotFound,
  matchdaySquadInvalidTransition,
  matchdaySquadFixtureNotSelectable,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdaySquadEvent } from "../events/index.ts";
import {
  MATCHDAY_SQUAD_STATUSES,
  domainEventMeta,
  nowIso,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdaySquadListQuery {
  status?: string;
  fixtureId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchdaySquadInput {
  fixtureId: string;
  playerId: string;
  role?: string;
  status?: string;
}

export interface UpdateMatchdaySquadInput {
  role?: string;
  status?: string;
}

/** Fixture statuses for which squad selection is allowed. */
const SELECTABLE_FIXTURE_STATUSES = ["scheduled", "postponed"];

export class MatchdaySquadService {
  private readonly squads: MatchdaySquadRepository;
  private readonly fixtures: FixtureRepository;

  constructor(private readonly db: SqlClient) {
    this.squads = new MatchdaySquadRepository(db);
    this.fixtures = new FixtureRepository(db);
  }

  async list(clubId: string, query: MatchdaySquadListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHDAY_SQUAD_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown squad status: ${query.status}`);
    }

    const { rows, total } = await this.squads.list(clubId, {
      status: query.status,
      fixtureId: query.fixtureId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdaySquad), total, page, limit);
  }

  async get(clubId: string, selectionId: string) {
    const row = await this.squads.findById(clubId, selectionId);
    if (!row) {
      throw matchdaySquadNotFound(selectionId);
    }
    return toMatchdaySquad(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdaySquadInput,
    correlationId?: string,
  ) {
    const fixture = await this.fixtures.findById(clubId, input.fixtureId);
    if (!fixture) {
      throw fixtureNotFound(input.fixtureId);
    }
    if (!SELECTABLE_FIXTURE_STATUSES.includes(fixture.status)) {
      throw matchdaySquadFixtureNotSelectable({
        fixtureId: input.fixtureId,
        status: fixture.status,
      });
    }

    if (input.status && !MATCHDAY_SQUAD_STATUSES.includes(input.status as never)) {
      throw invalidInput(`Unknown squad status: ${input.status}`);
    }

    const duplicate = await this.squads.findByFixtureAndPlayer(
      clubId,
      input.fixtureId,
      input.playerId,
    );
    if (duplicate) {
      throw invalidInput(
        "Player already has a squad selection for this fixture",
        { fixtureId: input.fixtureId, playerId: input.playerId },
      );
    }

    const selection = await this.squads.create({
      clubId,
      fixtureId: input.fixtureId,
      playerId: input.playerId,
      role: input.role,
      status: input.status,
    });

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "selected",
        toMatchdaySquad(selection),
        domainEventMeta(clubId, actorId, "matchday_squad", selection.id, correlationId),
      ),
    );

    return toMatchdaySquad(selection);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    fields: UpdateMatchdaySquadInput,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }

    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        reason: `Squad selection is ${existing.approval_status}`,
      });
    }

    if (fields.status && !MATCHDAY_SQUAD_STATUSES.includes(fields.status as never)) {
      throw invalidInput(`Unknown squad status: ${fields.status}`);
    }

    const updated = await this.squads.update(clubId, selectionId, {
      role: fields.role,
      status: fields.status,
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "updated",
        { selectionId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId),
      ),
    );

    return toMatchdaySquad(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }
    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        from: existing.approval_status,
        to: "approved",
      });
    }

    const updated = await this.squads.update(clubId, selectionId, {
      approvalStatus: "approved",
      reviewedBy: actorId ?? null,
      reviewedAt: nowIso(),
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "approved",
        toMatchdaySquad(updated),
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
      ),
    );

    return toMatchdaySquad(updated);
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }
    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        from: existing.approval_status,
        to: "rejected",
      });
    }

    const updated = await this.squads.update(clubId, selectionId, {
      approvalStatus: "rejected",
      status: "excluded",
      reviewedBy: actorId ?? null,
      reviewedAt: nowIso(),
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "rejected",
        toMatchdaySquad(updated),
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
      ),
    );

    return toMatchdaySquad(updated);
  }
}

export async function getMatchdaySquadService(): Promise<MatchdaySquadService> {
  return new MatchdaySquadService(await getDatabaseClient());
}
