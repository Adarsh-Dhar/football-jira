import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TemplatesRepository,
  toTemplates,
} from "../repositories/templates.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  templatesNotFound,
  templatesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTemplatesEvent, templatesEventNames } from "../events/index.ts";
import {
  TEMPLATES_STATUSES,
  TEMPLATES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TemplatesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTemplatesInput {
  title: string;
  templateType: string;
  contentRef?: string;
}

export interface UpdateTemplatesInput {
  title?: string;
  templateType?: string;
  contentRef?: string;
  status?: string;
}


export class TemplatesService {
  private readonly repo: TemplatesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TemplatesRepository(db);
  }

  async list(clubId: string, query: TemplatesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TEMPLATES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown templates status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTemplates), total, page, limit);
  }

  async get(clubId: string, templatesId: string) {
    const row = await this.repo.findById(clubId, templatesId);
    if (!row) {
      throw templatesNotFound(templatesId);
    }
    return toTemplates(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTemplatesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TemplatesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        templateType: input.templateType,
        contentRef: input.contentRef,
      });

      await outbox.append(
        createTemplatesEvent(
          "created",
          toTemplates(row),
          domainEventMeta(clubId, actorId, "templates", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTemplates(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    templatesId: string,
    fields: UpdateTemplatesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, templatesId);
    if (!existing) {
      throw templatesNotFound(templatesId);
    }

    if (fields.status !== undefined) {
      if (!TEMPLATES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown templates status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TEMPLATES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw templatesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TemplatesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, templatesId, {
        title: fields.title,
        templateType: fields.templateType,
        contentRef: fields.contentRef,
        status: fields.status,
      });
      if (!row) {
        throw templatesNotFound(templatesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "templates",
        templatesId,
        correlationId,
      );
      const mapped = toTemplates(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTemplatesEvent(
            fields.status as keyof typeof templatesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTemplatesEvent(
          "updated",
          { templatesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTemplates(updated);
  }

}

export async function getTemplatesService(): Promise<TemplatesService> {
  return new TemplatesService(await getDatabaseClient());
}
