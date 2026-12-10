import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OrganisationUnitsRepository,
  toOrganisationUnits,
} from "../repositories/organisation-units.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  organisationUnitsNotFound,
  organisationUnitsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createOrganisationUnitsEvent, organisationUnitsEventNames } from "../events/index.ts";
import {
  ORGANISATION_UNITS_STATUSES,
  ORGANISATION_UNITS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface OrganisationUnitsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateOrganisationUnitsInput {
  name: string;
  unitType: string;
  parentId?: string;
}

export interface UpdateOrganisationUnitsInput {
  name?: string;
  unitType?: string;
  parentId?: string;
  status?: string;
}


export class OrganisationUnitsService {
  private readonly repo: OrganisationUnitsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new OrganisationUnitsRepository(db);
  }

  async list(clubId: string, query: OrganisationUnitsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ORGANISATION_UNITS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown organisation-units status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toOrganisationUnits), total, page, limit);
  }

  async get(clubId: string, organisation_unitsId: string) {
    const row = await this.repo.findById(clubId, organisation_unitsId);
    if (!row) {
      throw organisationUnitsNotFound(organisation_unitsId);
    }
    return toOrganisationUnits(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOrganisationUnitsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new OrganisationUnitsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        unitType: input.unitType,
        parentId: input.parentId,
      });

      await outbox.append(
        createOrganisationUnitsEvent(
          "created",
          toOrganisationUnits(row),
          domainEventMeta(clubId, actorId, "organisation_units", row.id, correlationId),
        ),
      );
      return row;
    });

    return toOrganisationUnits(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    organisation_unitsId: string,
    fields: UpdateOrganisationUnitsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, organisation_unitsId);
    if (!existing) {
      throw organisationUnitsNotFound(organisation_unitsId);
    }

    if (fields.status !== undefined) {
      if (!ORGANISATION_UNITS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown organisation-units status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ORGANISATION_UNITS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw organisationUnitsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new OrganisationUnitsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, organisation_unitsId, {
        name: fields.name,
        unitType: fields.unitType,
        parentId: fields.parentId,
        status: fields.status,
      });
      if (!row) {
        throw organisationUnitsNotFound(organisation_unitsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "organisation_units",
        organisation_unitsId,
        correlationId,
      );
      const mapped = toOrganisationUnits(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createOrganisationUnitsEvent(
            fields.status as keyof typeof organisationUnitsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createOrganisationUnitsEvent(
          "updated",
          { organisation_unitsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toOrganisationUnits(updated);
  }

}

export async function getOrganisationUnitsService(): Promise<OrganisationUnitsService> {
  return new OrganisationUnitsService(await getDatabaseClient());
}
