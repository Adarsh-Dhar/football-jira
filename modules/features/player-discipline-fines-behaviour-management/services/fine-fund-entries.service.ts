import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FineFundEntriesRepository,
  toFineFundEntries,
} from "../repositories/fine-fund-entries.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fineFundEntriesNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFineFundEntriesEvent, fineFundEntriesEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface FineFundEntriesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFineFundEntriesInput {
  entryType: string;
  amount: number;
  purpose?: string;
}

export interface UpdateFineFundEntriesInput {
  entryType?: string;
  amount?: number;
  purpose?: string;
}


export class FineFundEntriesService {
  private readonly repo: FineFundEntriesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FineFundEntriesRepository(db);
  }

  async list(clubId: string, query: FineFundEntriesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toFineFundEntries), total, page, limit);
  }

  async get(clubId: string, fine_fund_entriesId: string) {
    const row = await this.repo.findById(clubId, fine_fund_entriesId);
    if (!row) {
      throw fineFundEntriesNotFound(fine_fund_entriesId);
    }
    return toFineFundEntries(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFineFundEntriesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FineFundEntriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        entryType: input.entryType,
        amount: input.amount,
        purpose: input.purpose,
      });

      await outbox.append(
        createFineFundEntriesEvent(
          "created",
          toFineFundEntries(row),
          domainEventMeta(clubId, actorId, "fine_fund_entries", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFineFundEntries(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    fine_fund_entriesId: string,
    fields: UpdateFineFundEntriesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, fine_fund_entriesId);
    if (!existing) {
      throw fineFundEntriesNotFound(fine_fund_entriesId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FineFundEntriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, fine_fund_entriesId, {
        entryType: fields.entryType,
        amount: fields.amount,
        purpose: fields.purpose,
      });
      if (!row) {
        throw fineFundEntriesNotFound(fine_fund_entriesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "fine_fund_entries",
        fine_fund_entriesId,
        correlationId,
      );
      const mapped = toFineFundEntries(row);



      await outbox.append(
        createFineFundEntriesEvent(
          "updated",
          { fine_fund_entriesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFineFundEntries(updated);
  }

}

export async function getFineFundEntriesService(): Promise<FineFundEntriesService> {
  return new FineFundEntriesService(await getDatabaseClient());
}
