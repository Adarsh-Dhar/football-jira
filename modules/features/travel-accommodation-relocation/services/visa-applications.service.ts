import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  VisaApplicationsRepository,
  toVisaApplications,
} from "../repositories/visa-applications.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  visaApplicationsNotFound,
  visaApplicationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createVisaApplicationsEvent, visaApplicationsEventNames } from "../events/index.ts";
import {
  VISA_APPLICATIONS_STATUSES,
  VISA_APPLICATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface VisaApplicationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateVisaApplicationsInput {
  personId: string;
  visaType: string;
  submittedOn?: string;
  decisionOn?: string;
}

export interface UpdateVisaApplicationsInput {
  personId?: string;
  visaType?: string;
  submittedOn?: string;
  decisionOn?: string;
  status?: string;
}


export class VisaApplicationsService {
  private readonly repo: VisaApplicationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new VisaApplicationsRepository(db);
  }

  async list(clubId: string, query: VisaApplicationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !VISA_APPLICATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown visa-applications status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toVisaApplications), total, page, limit);
  }

  async get(clubId: string, visa_applicationsId: string) {
    const row = await this.repo.findById(clubId, visa_applicationsId);
    if (!row) {
      throw visaApplicationsNotFound(visa_applicationsId);
    }
    return toVisaApplications(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateVisaApplicationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new VisaApplicationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        personId: input.personId,
        visaType: input.visaType,
        submittedOn: input.submittedOn,
        decisionOn: input.decisionOn,
      });

      await outbox.append(
        createVisaApplicationsEvent(
          "created",
          toVisaApplications(row),
          domainEventMeta(clubId, actorId, "visa_applications", row.id, correlationId),
        ),
      );
      return row;
    });

    return toVisaApplications(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    visa_applicationsId: string,
    fields: UpdateVisaApplicationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, visa_applicationsId);
    if (!existing) {
      throw visaApplicationsNotFound(visa_applicationsId);
    }

    if (fields.status !== undefined) {
      if (!VISA_APPLICATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown visa-applications status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          VISA_APPLICATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw visaApplicationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new VisaApplicationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, visa_applicationsId, {
        personId: fields.personId,
        visaType: fields.visaType,
        submittedOn: fields.submittedOn,
        decisionOn: fields.decisionOn,
        status: fields.status,
      });
      if (!row) {
        throw visaApplicationsNotFound(visa_applicationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "visa_applications",
        visa_applicationsId,
        correlationId,
      );
      const mapped = toVisaApplications(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createVisaApplicationsEvent(
            fields.status as keyof typeof visaApplicationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createVisaApplicationsEvent(
          "updated",
          { visa_applicationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toVisaApplications(updated);
  }

}

export async function getVisaApplicationsService(): Promise<VisaApplicationsService> {
  return new VisaApplicationsService(await getDatabaseClient());
}
