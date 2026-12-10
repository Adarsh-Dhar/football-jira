import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  IssuesRepository,
  toIssues,
} from "../repositories/issues.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  issuesNotFound,
  issuesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createIssuesEvent, issuesEventNames } from "../events/index.ts";
import {
  ISSUES_STATUSES,
  ISSUES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface IssuesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateIssuesInput {
  itemId: string;
  issuedToId: string;
  issuedOn?: string;
}

export interface UpdateIssuesInput {
  itemId?: string;
  issuedToId?: string;
  issuedOn?: string;
  status?: string;
}


export class IssuesService {
  private readonly repo: IssuesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new IssuesRepository(db);
  }

  async list(clubId: string, query: IssuesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ISSUES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown issues status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toIssues), total, page, limit);
  }

  async get(clubId: string, issuesId: string) {
    const row = await this.repo.findById(clubId, issuesId);
    if (!row) {
      throw issuesNotFound(issuesId);
    }
    return toIssues(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateIssuesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new IssuesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        itemId: input.itemId,
        issuedToId: input.issuedToId,
        issuedOn: input.issuedOn,
      });

      await outbox.append(
        createIssuesEvent(
          "created",
          toIssues(row),
          domainEventMeta(clubId, actorId, "issues", row.id, correlationId),
        ),
      );
      return row;
    });

    return toIssues(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    issuesId: string,
    fields: UpdateIssuesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, issuesId);
    if (!existing) {
      throw issuesNotFound(issuesId);
    }

    if (fields.status !== undefined) {
      if (!ISSUES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown issues status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ISSUES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw issuesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new IssuesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, issuesId, {
        itemId: fields.itemId,
        issuedToId: fields.issuedToId,
        issuedOn: fields.issuedOn,
        status: fields.status,
      });
      if (!row) {
        throw issuesNotFound(issuesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "issues",
        issuesId,
        correlationId,
      );
      const mapped = toIssues(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createIssuesEvent(
            fields.status as keyof typeof issuesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createIssuesEvent(
          "updated",
          { issuesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toIssues(updated);
  }

}

export async function getIssuesService(): Promise<IssuesService> {
  return new IssuesService(await getDatabaseClient());
}
