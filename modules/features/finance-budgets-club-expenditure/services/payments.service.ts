import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InvoicesRepository,
  toInvoices,
} from "../repositories/invoices.repository.ts";
import {
  PaymentsRepository,
  toPayments,
} from "../repositories/payments.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { insertAuditRecord } from "../repositories/audit.repository.ts";
import {
  invoicesNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createInvoicesEvent } from "../events/invoices.events.ts";
import { createPaymentsEvent } from "../events/payments.events.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";

export interface PaymentsListQuery {
  page?: number;
  pageSize?: number;
}

export interface RecordPaymentInput {
  amount: number;
  currency?: string;
  paidOn?: string;
  method: string;
  reference?: string;
}

/** Invoice statuses that may receive payments. */
const PAYABLE_STATUSES = ["approved", "partially_paid"];

const EPSILON = 0.000001;

export class PaymentsService {
  private readonly db: SqlClient;

  constructor(db: SqlClient) {
    this.db = db;
  }

  /**
   * Payment history for an invoice plus its live balance summary.
   */
  async listForInvoice(
    clubId: string,
    invoiceId: string,
    query: PaymentsListQuery,
  ) {
    const invoices = new InvoicesRepository(this.db);
    const invoice = await invoices.findById(clubId, invoiceId);
    if (!invoice) {
      throw invoicesNotFound(invoiceId);
    }

    const payments = new PaymentsRepository(this.db);
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await payments.listByInvoice(clubId, invoiceId, {
      page,
      limit,
    });

    const paidTotal = await payments.recordedTotal(clubId, invoiceId);
    const amount = Number(invoice.amount);
    const outstanding = Math.max(amount - paidTotal, 0);

    return {
      invoice: {
        ...toInvoices(invoice),
        amountPaid: paidTotal,
        outstandingAmount: outstanding,
        paymentStatus:
          paidTotal <= EPSILON
            ? "unpaid"
            : outstanding <= EPSILON
              ? "fully_paid"
              : "partially_paid",
      },
      payments: paginatedResult(rows.map(toPayments), total, page, limit),
    };
  }

  /**
   * Record a (possibly partial) payment against an approved invoice.
   * Runs in one transaction: payment row, invoice amount_paid and
   * derived status, outbox event and audit record commit together.
   */
  async record(
    clubId: string,
    actorId: string | undefined,
    invoiceId: string,
    input: RecordPaymentInput,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const invoices = new InvoicesRepository(tx);
      const payments = new PaymentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      // Lock the invoice row for the duration of the transaction so
      // concurrent payments serialise here; the payment totals below
      // are then recalculated against committed rows only.
      const invoice = await invoices.findByIdForUpdate(clubId, invoiceId);
      if (!invoice) {
        throw invoicesNotFound(invoiceId);
      }
      if (!PAYABLE_STATUSES.includes(invoice.status)) {
        throw invalidInput(
          `Invoice ${invoiceId} is '${invoice.status}' and cannot receive payments`,
          { invoiceId, status: invoice.status },
        );
      }

      // Every invoice must carry a currency before it can receive
      // money. Payments always inherit the invoice currency - a
      // supplied currency that differs is rejected, and a missing
      // invoice currency means the invoice still needs manual
      // reconciliation against club accounting records.
      const invoiceCurrency = invoice.currency
        ? String(invoice.currency).toUpperCase()
        : null;
      if (!invoiceCurrency) {
        throw invalidInput(
          `Invoice ${invoiceId} has no currency assigned; reconcile it before recording payments`,
          { invoiceId },
        );
      }
      if (
        input.currency &&
        input.currency.trim().toUpperCase() !== invoiceCurrency
      ) {
        throw invalidInput(
          `Payment currency ${input.currency} does not match invoice currency ${invoiceCurrency}`,
          { invoiceId, currency: input.currency, invoiceCurrency },
        );
      }
      const paymentCurrency = invoiceCurrency;

      // Legacy payments recorded in a different currency would be
      // summed into the balance by recordedTotal(); refuse to add to
      // a mixed-currency ledger until it is reconciled.
      const recordedCurrencies = await payments.recordedCurrencies(
        clubId,
        invoiceId,
      );
      const foreign = recordedCurrencies.filter((c) => c !== invoiceCurrency);
      if (foreign.length > 0) {
        throw invalidInput(
          `Recorded payments use currency ${foreign.join(", ")}; reconcile them before recording more payments`,
          { invoiceId, invoiceCurrency, recorded: recordedCurrencies },
        );
      }

      const paidSoFar = await payments.recordedTotal(clubId, invoiceId);
      const invoiceAmount = Number(invoice.amount);
      const outstanding = invoiceAmount - paidSoFar;

      if (input.amount <= 0) {
        throw invalidInput("Payment amount must be positive");
      }
      if (input.amount > outstanding + EPSILON) {
        throw invalidInput(
          `Payment of ${input.amount} exceeds the outstanding balance of ${outstanding}`,
          { invoiceId, amount: input.amount, outstanding },
        );
      }

      const paymentRow = await payments.create({
        clubId,
        invoiceId,
        amount: input.amount,
        currency: paymentCurrency,
        paidOn: input.paidOn ?? new Date().toISOString().slice(0, 10),
        method: input.method,
        reference: input.reference,
        recordedBy: actorId,
      });

      const newPaidTotal = paidSoFar + input.amount;
      const fullyPaid = newPaidTotal >= invoiceAmount - EPSILON;
      const newStatus = fullyPaid ? "paid" : "partially_paid";

      const updatedInvoice = await invoices.update(clubId, invoiceId, {
        amountPaid: newPaidTotal,
        status: newStatus,
      });
      if (!updatedInvoice) {
        throw invoicesNotFound(invoiceId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "payments",
        paymentRow.id,
        correlationId,
      );

      await outbox.append(
        createPaymentsEvent("recorded", toPayments(paymentRow), meta),
      );
      await outbox.append(
        createInvoicesEvent(
          newStatus as "paid" | "partially_paid",
          toInvoices(updatedInvoice),
          { ...meta, aggregateType: "invoices", aggregateId: invoiceId },
        ),
      );

      // Every payment transaction is audited, including who recorded it.
      await insertAuditRecord(tx, {
        clubId,
        actorId,
        action: "payments.record",
        resourceType: "payments",
        resourceId: paymentRow.id,
        outcome: "success",
        occurredAt: new Date().toISOString(),
        metadata: {
          invoiceId,
          amount: input.amount,
          currency: paymentCurrency ?? null,
          method: input.method,
          reference: input.reference ?? null,
          invoiceStatus: newStatus,
          amountPaid: newPaidTotal,
        },
      });

      return {
        payment: toPayments(paymentRow),
        invoice: {
          ...toInvoices(updatedInvoice),
          amountPaid: newPaidTotal,
          outstandingAmount: Math.max(invoiceAmount - newPaidTotal, 0),
        },
      };
    });
  }
}

export async function getPaymentsService(): Promise<PaymentsService> {
  return new PaymentsService(await getDatabaseClient());
}
