import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FormationRepository,
  toFormation,
} from "../repositories/formation.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  formationNotFound,
  formationInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFormationEvent } from "../events/index.ts";
import {
  FORMATION_STATUSES,
  FORMATION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FormationListQuery {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateFormationInput {
  name: string;
  structure?: string;
}

export interface UpdateFormationInput {
  name?: string;
  structure?: string;
  status?: string;
}

export class FormationService {
  private readonly formations: FormationRepository;

  constructor(private readonly db: SqlClient) {
    this.formations = new FormationRepository(db);
  }

  async list(clubId: string, query: FormationListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FORMATION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown formation status: ${query.status}`);
    }

    const { rows, total } = await this.formations.list(clubId, {
      status: query.status,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFormation), total, page, limit);
  }

  async get(clubId: string, formationId: string) {
    const row = await this.formations.findById(clubId, formationId);
    if (!row) {
      throw formationNotFound(formationId);
    }
    return toFormation(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFormationInput,
    correlationId?: string,
  ) {
    const formation = await this.formations.create({
      clubId,
      name: input.name,
      structure: input.structure,
    });

    await new EventOutboxWriter(this.db).append(
      createFormationEvent(
        "created",
        toFormation(formation),
        domainEventMeta(clubId, actorId, "formation", formation.id, correlationId),
      ),
    );

    return toFormation(formation);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    formationId: string,
    fields: UpdateFormationInput,
    correlationId?: string,
  ) {
    const existing = await this.formations.findById(clubId, formationId);
    if (!existing) {
      throw formationNotFound(formationId);
    }

    if (fields.status !== undefined) {
      if (!FORMATION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown formation status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          FORMATION_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw formationInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await this.formations.update(clubId, formationId, {
      name: fields.name,
      structure: fields.structure,
      status: fields.status,
    });
    if (!updated) {
      throw formationNotFound(formationId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "formation",
      formationId,
      correlationId,
    );
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "retired" && existing.status !== "retired") {
      await outbox.append(
        createFormationEvent("retired", toFormation(updated), meta),
      );
    } else if (fields.status === "active" && existing.status !== "active") {
      await outbox.append(
        createFormationEvent("reactivated", toFormation(updated), meta),
      );
    } else {
      await outbox.append(
        createFormationEvent(
          "updated",
          { formationId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toFormation(updated);
  }
}

export async function getFormationService(): Promise<FormationService> {
  return new FormationService(await getDatabaseClient());
}
