import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DietaryRequirementsRepository,
  toDietaryRequirements,
} from "../repositories/dietary-requirements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  dietaryRequirementsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDietaryRequirementsEvent, dietaryRequirementsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface DietaryRequirementsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDietaryRequirementsInput {
  personId: string;
  requirementType: string;
  notes?: string;
}

export interface UpdateDietaryRequirementsInput {
  personId?: string;
  requirementType?: string;
  notes?: string;
}


export class DietaryRequirementsService {
  private readonly repo: DietaryRequirementsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DietaryRequirementsRepository(db);
  }

  async list(clubId: string, query: DietaryRequirementsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toDietaryRequirements), total, page, limit);
  }

  async get(clubId: string, dietary_requirementsId: string) {
    const row = await this.repo.findById(clubId, dietary_requirementsId);
    if (!row) {
      throw dietaryRequirementsNotFound(dietary_requirementsId);
    }
    return toDietaryRequirements(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDietaryRequirementsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DietaryRequirementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        personId: input.personId,
        requirementType: input.requirementType,
        notes: input.notes,
      });

      await outbox.append(
        createDietaryRequirementsEvent(
          "created",
          toDietaryRequirements(row),
          domainEventMeta(clubId, actorId, "dietary_requirements", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDietaryRequirements(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    dietary_requirementsId: string,
    fields: UpdateDietaryRequirementsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, dietary_requirementsId);
    if (!existing) {
      throw dietaryRequirementsNotFound(dietary_requirementsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DietaryRequirementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, dietary_requirementsId, {
        personId: fields.personId,
        requirementType: fields.requirementType,
        notes: fields.notes,
      });
      if (!row) {
        throw dietaryRequirementsNotFound(dietary_requirementsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "dietary_requirements",
        dietary_requirementsId,
        correlationId,
      );
      const mapped = toDietaryRequirements(row);



      await outbox.append(
        createDietaryRequirementsEvent(
          "updated",
          { dietary_requirementsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDietaryRequirements(updated);
  }

}

export async function getDietaryRequirementsService(): Promise<DietaryRequirementsService> {
  return new DietaryRequirementsService(await getDatabaseClient());
}
