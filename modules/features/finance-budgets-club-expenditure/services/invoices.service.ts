import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InvoicesRepository,
  toInvoices,
} from "../repositories/invoices.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invoicesNotFound,
  invoicesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createInvoicesEvent, invoicesEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  INVOICES_STATUSES,
  INVOICES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface InvoicesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateInvoicesInput {
  supplierId?: string;
  invoiceRef: string;
  amount: number;
  currency?: string;
  dueOn?: string;
}

export interface UpdateInvoicesInput {
  supplierId?: string;
  invoiceRef?: string;
  amount?: number;
  currency?: string;
  dueOn?: string;
  status?: string;
}


export class InvoicesService {
  private readonly repo: InvoicesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new InvoicesRepository(db);
  }

  async list(clubId: string, query: InvoicesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INVOICES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown invoices status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toInvoices), total, page, limit);
  }

  async get(clubId: string, invoicesId: string) {
    const row = await this.repo.findById(clubId, invoicesId);
    if (!row) {
      throw invoicesNotFound(invoicesId);
    }
    return toInvoices(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInvoicesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new InvoicesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        supplierId: input.supplierId,
        invoiceRef: input.invoiceRef,
        amount: input.amount,
        currency: input.currency,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createInvoicesEvent(
          "created",
          toInvoices(row),
          domainEventMeta(clubId, actorId, "invoices", row.id, correlationId),
        ),
      );

      // Invoices arrive as 'received' and need sign-off before
      // payment - raise the shared approval.
      await requestDomainApproval(tx, {
        clubId,
        title: `Invoice: ${input.invoiceRef ?? row.id}`,
        description: `Amount: ${input.amount}`,
        payload: { amount: input.amount, supplierId: input.supplierId ?? null },
        sourceModule: "finance",
        sourceRef: `invoice:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toInvoices(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    invoicesId: string,
    fields: UpdateInvoicesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, invoicesId);
    if (!existing) {
      throw invoicesNotFound(invoicesId);
    }

    if (fields.status !== undefined) {
      // 'paid' and 'partially_paid' are payment-ledger states: they may
      // only be reached by recording real payments through
      // POST /invoices/:id/payments, never by a generic status update.
      if (fields.status === "paid" || fields.status === "partially_paid") {
        throw invalidInput(
          `Invoice status '${fields.status}' is managed by the payment ledger; record a payment instead`,
        );
      }
      if (!INVOICES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown invoices status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INVOICES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw invoicesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    // Payment-ledger invariants: once money has been recorded against
    // an invoice its amount can never drop below what was paid, and
    // its currency is frozen so payments stay denominated correctly.
    const paidSoFar = Number(existing.amount_paid ?? 0);
    if (fields.amount !== undefined && fields.amount < paidSoFar) {
      throw invalidInput(
        `Invoice amount ${fields.amount} is below the ${paidSoFar} already paid`,
        { invoicesId, amount: fields.amount, amountPaid: paidSoFar },
      );
    }
    if (
      fields.currency !== undefined &&
      paidSoFar > 0 &&
      String(fields.currency).toUpperCase() !==
        String(existing.currency ?? "").toUpperCase()
    ) {
      throw invalidInput(
        `Invoice currency cannot change after payments have been recorded`,
        { invoicesId, currency: fields.currency },
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InvoicesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, invoicesId, {
        supplierId: fields.supplierId,
        invoiceRef: fields.invoiceRef,
        amount: fields.amount,
        currency: fields.currency,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw invoicesNotFound(invoicesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "invoices",
        invoicesId,
        correlationId,
      );
      const mapped = toInvoices(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createInvoicesEvent(
            fields.status as keyof typeof invoicesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createInvoicesEvent(
          "updated",
          { invoicesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toInvoices(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    invoicesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      invoicesId,
      "approved",
      correlationId,
    );
  }
  /** reject -> disputed (flagged for review) */
  async reject(
    clubId: string,
    actorId: string | undefined,
    invoicesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      invoicesId,
      "disputed",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    invoicesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, invoicesId);
    if (!existing) {
      throw invoicesNotFound(invoicesId);
    }
    if (
      !isValidTransition(
        INVOICES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw invoicesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InvoicesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, invoicesId, {
        status: targetStatus,
      });
      if (!row) {
        throw invoicesNotFound(invoicesId);
      }

      await outbox.append(
        createInvoicesEvent(
          targetStatus as keyof typeof invoicesEventNames,
          toInvoices(row),
          domainEventMeta(
            clubId,
            actorId,
            "invoices",
            invoicesId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved" || targetStatus === "disputed") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "finance",
          sourceRef: `invoice:${invoicesId}`,
          decision: targetStatus === "approved" ? "approved" : "rejected",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toInvoices(updated);
  }

}

export async function getInvoicesService(): Promise<InvoicesService> {
  return new InvoicesService(await getDatabaseClient());
}
