import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ProgrammeRepository,
  toProgramme,
} from "../repositories/programme.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  programmeNotFound,
  programmeInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createProgrammeEvent } from "../events/index.ts";
import {
  PROGRAMME_STATUSES,
  PROGRAMME_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ProgrammeListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateProgrammeInput {
  playerId?: string;
  title: string;
  startOn?: string;
}

export interface UpdateProgrammeInput {
  playerId?: string;
  title?: string;
  startOn?: string;
  status?: string;
}

export class ProgrammeService {
  private readonly programmes: ProgrammeRepository;

  constructor(private readonly db: SqlClient) {
    this.programmes = new ProgrammeRepository(db);
  }

  async list(clubId: string, query: ProgrammeListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PROGRAMME_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown programme status: ${query.status}`);
    }

    const { rows, total } = await this.programmes.list(clubId, {
      status: query.status,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toProgramme), total, page, limit);
  }

  async get(clubId: string, programmeId: string) {
    const row = await this.programmes.findById(clubId, programmeId);
    if (!row) {
      throw programmeNotFound(programmeId);
    }
    return toProgramme(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateProgrammeInput,
    correlationId?: string,
  ) {
    const programme = await this.programmes.create({
      clubId,
      playerId: input.playerId,
      title: input.title,
      startOn: input.startOn,
    });

    await new EventOutboxWriter(this.db).append(
      createProgrammeEvent(
        "created",
        toProgramme(programme),
        domainEventMeta(clubId, actorId, "programme", programme.id, correlationId),
      ),
    );

    return toProgramme(programme);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    programmeId: string,
    fields: UpdateProgrammeInput,
  ) {
    const existing = await this.programmes.findById(clubId, programmeId);
    if (!existing) {
      throw programmeNotFound(programmeId);
    }

    if (existing.status === "completed") {
      throw programmeInvalidTransition({
        reason: "Completed programmes cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!PROGRAMME_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown programme status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(PROGRAMME_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw programmeInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.programmes.update(clubId, programmeId, {
      playerId: fields.playerId,
      title: fields.title,
      startOn: fields.startOn,
      status: fields.status,
    });
    if (!updated) {
      throw programmeNotFound(programmeId);
    }

    const meta = domainEventMeta(clubId, actorId, "programme", programmeId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "active" && existing.status !== "active") {
      await outbox.append(
        createProgrammeEvent("activated", toProgramme(updated), meta),
      );
    } else if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createProgrammeEvent("completed", toProgramme(updated), meta),
      );
    } else {
      await outbox.append(
        createProgrammeEvent(
          "updated",
          { programmeId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toProgramme(updated);
  }
}

export async function getProgrammeService(): Promise<ProgrammeService> {
  return new ProgrammeService(await getDatabaseClient());
}
