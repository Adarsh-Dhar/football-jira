import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FineFundLedgerRepository,
  toFineFundLedger,
} from "../repositories/fine-fund-ledger.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fineFundLedgerNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFineFundLedgerEvent, fineFundLedgerEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface FineFundLedgerListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFineFundLedgerInput {
  entryType: string;
  amount: number;
  description?: string;
  fineRef?: string;
}

export interface UpdateFineFundLedgerInput {
  entryType?: string;
  amount?: number;
  description?: string;
  fineRef?: string;
}


export class FineFundLedgerService {
  private readonly repo: FineFundLedgerRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FineFundLedgerRepository(db);
  }

  async list(clubId: string, query: FineFundLedgerListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toFineFundLedger), total, page, limit);
  }

  async get(clubId: string, fine_fund_ledgerId: string) {
    const row = await this.repo.findById(clubId, fine_fund_ledgerId);
    if (!row) {
      throw fineFundLedgerNotFound(fine_fund_ledgerId);
    }
    return toFineFundLedger(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFineFundLedgerInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FineFundLedgerRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        entryType: input.entryType,
        amount: input.amount,
        description: input.description,
        fineRef: input.fineRef,
      });

      await outbox.append(
        createFineFundLedgerEvent(
          "created",
          toFineFundLedger(row),
          domainEventMeta(clubId, actorId, "fine_fund_ledger", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFineFundLedger(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    fine_fund_ledgerId: string,
    fields: UpdateFineFundLedgerInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, fine_fund_ledgerId);
    if (!existing) {
      throw fineFundLedgerNotFound(fine_fund_ledgerId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FineFundLedgerRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, fine_fund_ledgerId, {
        entryType: fields.entryType,
        amount: fields.amount,
        description: fields.description,
        fineRef: fields.fineRef,
      });
      if (!row) {
        throw fineFundLedgerNotFound(fine_fund_ledgerId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "fine_fund_ledger",
        fine_fund_ledgerId,
        correlationId,
      );
      const mapped = toFineFundLedger(row);



      await outbox.append(
        createFineFundLedgerEvent(
          "updated",
          { fine_fund_ledgerId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFineFundLedger(updated);
  }

}

export async function getFineFundLedgerService(): Promise<FineFundLedgerService> {
  return new FineFundLedgerService(await getDatabaseClient());
}
