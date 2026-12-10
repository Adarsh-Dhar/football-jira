import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadRepository,
  toSquad,
} from "../repositories/squad.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  squadNotFound,
  squadInvalidStatus,
  squadDuplicate,
  invalidInput,
} from "../errors/index.ts";
import { createSquadEvent } from "../events/index.ts";
import {
  SQUAD_STATUSES,
  SQUAD_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SquadListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSquadInput {
  name: string;
  season: string;
  squadType?: string;
}

export interface UpdateSquadInput {
  name?: string;
  season?: string;
  squadType?: string;
  status?: string;
}

export class SquadService {
  private readonly squads: SquadRepository;

  constructor(private readonly db: SqlClient) {
    this.squads = new SquadRepository(db);
  }

  async list(clubId: string, query: SquadListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SQUAD_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown squad status: ${query.status}`);
    }

    const { rows, total } = await this.squads.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSquad), total, page, limit);
  }

  async get(clubId: string, squadId: string) {
    const row = await this.squads.findById(clubId, squadId);
    if (!row) {
      throw squadNotFound(squadId);
    }
    return toSquad(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadInput,
    correlationId?: string,
  ) {
    const duplicate = await this.squads.findByNameAndSeason(
      clubId,
      input.name,
      input.season,
    );
    if (duplicate) {
      throw squadDuplicate({ name: input.name, season: input.season });
    }

    const squad = await this.squads.create({
      clubId,
      name: input.name,
      season: input.season,
      squadType: input.squadType,
    });

    await new EventOutboxWriter(this.db).append(
      createSquadEvent(
        "created",
        toSquad(squad),
        domainEventMeta(
          clubId,
          actorId,
          "squad",
          squad.id,
          correlationId,
        ),
      ),
    );

    return toSquad(squad);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    squadId: string,
    fields: UpdateSquadInput,
    correlationId?: string,
  ) {
    const existing = await this.squads.findById(clubId, squadId);
    if (!existing) {
      throw squadNotFound(squadId);
    }

    if (existing.status === "archived") {
      throw squadInvalidStatus({
        reason: "Archived squads cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!SQUAD_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown squad status: ${fields.status}`);
      }
      if (
        fields.status !== existing.status &&
        !isValidTransition(
          SQUAD_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw squadInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    // Renaming into an existing name+season pair collides.
    const nextName = fields.name ?? existing.name;
    const nextSeason = fields.season ?? existing.season;
    if (nextName !== existing.name || nextSeason !== existing.season) {
      const duplicate = await this.squads.findByNameAndSeason(
        clubId,
        nextName,
        nextSeason,
      );
      if (duplicate && duplicate.id !== existing.id) {
        throw squadDuplicate({ name: nextName, season: nextSeason });
      }
    }

    const updated = await this.squads.update(clubId, squadId, {
      name: fields.name,
      season: fields.season,
      squadType: fields.squadType,
      status: fields.status,
    });
    if (!updated) {
      throw squadNotFound(squadId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "squad",
      squadId,
      correlationId,
    );
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "archived" && existing.status !== "archived") {
      await outbox.append(
        createSquadEvent("archived", toSquad(updated), meta),
      );
    } else {
      await outbox.append(
        createSquadEvent(
          "updated",
          { squadId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toSquad(updated);
  }
}

export async function getSquadService(): Promise<SquadService> {
  return new SquadService(await getDatabaseClient());
}
