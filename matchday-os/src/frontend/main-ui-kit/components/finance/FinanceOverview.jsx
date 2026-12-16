import React from "react";
import { Inline, ProgressBar, SectionMessage, Stack, Text } from "@forge/react";

import { LoadingOrError, Panel, safeText, useApiList } from "../shared/ui";

const FIN = "/modules/finance-budgets-club-expenditure";

function money(value, currency) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  const formatted = amount.toLocaleString(undefined, {
    maximumFractionDigits: 0,
  });
  return currency ? `${currency} ${formatted}` : formatted;
}

/**
 * FinanceOverview is the budget-versus-actual dashboard panel:
 * per-currency budget position, open invoice exposure, pending
 * purchase commitments and expense-report totals. All figures are
 * computed client-side from the real list endpoints and grouped by
 * currency - a GBP figure is never added to an INR one.
 */
export default function FinanceOverview() {
  const budgets = useApiList(`${FIN}/budgets`, { pageSize: 100 });
  const lines = useApiList(`${FIN}/budget-lines`, { pageSize: 100 });
  const invoices = useApiList(`${FIN}/invoices`, { pageSize: 100 });
  const purchases = useApiList(`${FIN}/purchase-requests`, { pageSize: 100 });
  const expenses = useApiList(`${FIN}/expense-reports`, { pageSize: 100 });

  const loading =
    budgets.loading || lines.loading || invoices.loading || purchases.loading || expenses.loading;
  const error =
    budgets.error || lines.error || invoices.error || purchases.error || expenses.error;

  const budgetRows = budgets.items;
  const budgetById = new Map(budgetRows.map((b) => [b.id, b]));

  // Records without a currency are never summed - their amounts are
  // denominationally meaningless. They are counted and surfaced as
  // needing reconciliation instead.
  let needsReconciliation = 0;
  const missingCurrency = () => {
    needsReconciliation += 1;
  };

  // Budget position grouped by the budget's own currency.
  const budgetGroups = new Map();
  for (const b of budgetRows) {
    if (!b.currency) {
      missingCurrency();
      continue;
    }
    const g = budgetGroups.get(b.currency) ?? { allocated: 0, spent: 0 };
    g.allocated += Number(b.amount) || 0;
    g.spent += Number(b.spentAmount) || 0;
    budgetGroups.set(b.currency, g);
  }

  // Open invoice exposure grouped by invoice currency.
  const openInvoices = invoices.items.filter((i) =>
    ["received", "submitted", "pending", "approved"].includes(i.status),
  );
  const invoiceExposure = new Map();
  for (const i of openInvoices) {
    if (!i.currency) {
      missingCurrency();
      continue;
    }
    const amount = Number(i.outstandingAmount) || Number(i.amount) || 0;
    invoiceExposure.set(
      i.currency,
      (invoiceExposure.get(i.currency) ?? 0) + amount,
    );
  }

  // Pending purchase commitments: a purchase request is denominated
  // by its own currency or, for legacy rows, by its linked budget's.
  // Requests with neither are counted for reconciliation.
  const pendingPurchases = purchases.items.filter((p) =>
    ["submitted", "pending", "approved"].includes(p.status),
  );
  const purchaseCommitments = new Map();
  for (const p of pendingPurchases) {
    const budget = p.budgetId ? budgetById.get(p.budgetId) : undefined;
    const currency = p.currency || budget?.currency;
    if (!currency) {
      missingCurrency();
      continue;
    }
    purchaseCommitments.set(
      currency,
      (purchaseCommitments.get(currency) ?? 0) + (Number(p.amount) || 0),
    );
  }

  // Expense-report totals grouped by report currency.
  const expenseTotals = new Map();
  for (const e of expenses.items) {
    if (!e.currency) {
      missingCurrency();
      continue;
    }
    expenseTotals.set(
      e.currency,
      (expenseTotals.get(e.currency) ?? 0) + (Number(e.total) || 0),
    );
  }

  // Every currency that appears anywhere gets a row so nothing is
  // hidden inside a mixed bucket.
  const currencies = new Set([
    ...budgetGroups.keys(),
    ...invoiceExposure.keys(),
    ...purchaseCommitments.keys(),
    ...expenseTotals.keys(),
  ]);

  return (
    <Panel
      title="Finance overview"
      subtitle="Budget position, invoice exposure and pending commitments, per currency."
    >
      <LoadingOrError loading={loading} error={error} />
      {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
      {!loading ? (
        <Stack space="space.150">
          {needsReconciliation > 0 ? (
            <SectionMessage appearance="warning">
              {needsReconciliation} record{needsReconciliation === 1 ? "" : "s"} missing a
              currency {needsReconciliation === 1 ? "needs" : "need"} reconciliation - their
              amounts are excluded from every total until a currency is assigned.
            </SectionMessage>
          ) : null}
          {currencies.size === 0 && needsReconciliation === 0 ? (
            <Text size="small" color="color.text.subtle">
              No financial activity yet.
            </Text>
          ) : (
            [...currencies].sort().map((currency) => {
              const budgetsForCurrency = budgetGroups.get(currency) ?? {
                allocated: 0,
                spent: 0,
              };
              const allocated = budgetsForCurrency.allocated;
              const spent = budgetsForCurrency.spent;
              const remaining = allocated - spent;
              const utilisation =
                allocated > 0 ? Math.min(100, (spent / allocated) * 100) : 0;
              return (
                <Stack key={currency} space="space.050">
                  <Inline spread="space-between" alignBlock="center">
                    <Text size="small" weight="semibold">
                      {`${currency} position`}
                    </Text>
                    <Text size="small">{utilisation.toFixed(0)}% utilised</Text>
                  </Inline>
                  <ProgressBar progress={utilisation} />
                  <Inline shouldWrap space="space.200">
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Allocated</Text>
                      <Text weight="semibold">{money(allocated, currency)}</Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Spent</Text>
                      <Text weight="semibold">{money(spent, currency)}</Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Remaining</Text>
                      <Text weight="semibold">{money(remaining, currency)}</Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Open invoices</Text>
                      <Text weight="semibold">
                        {money(invoiceExposure.get(currency) ?? 0, currency)}
                      </Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Pending purchases</Text>
                      <Text weight="semibold">
                        {money(purchaseCommitments.get(currency) ?? 0, currency)}
                      </Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Expense reports</Text>
                      <Text weight="semibold">
                        {money(expenseTotals.get(currency) ?? 0, currency)}
                      </Text>
                    </Stack>
                  </Inline>
                </Stack>
              );
            })
          )}
          <BudgetPerformance budgets={budgetRows} lines={lines.items} />
        </Stack>
      ) : null}
    </Panel>
  );
}

/**
 * BudgetPerformance lists each budget with planned vs actual spend
 * per budget line category - the budget-line allocation view.
 */
export function BudgetPerformance({ budgets, lines }) {
  if (!budgets.length) {
    return (
      <Text size="small" color="color.text.subtle">
        No budgets yet.
      </Text>
    );
  }
  return (
    <Stack space="space.100">
      <Text size="small" weight="semibold">Budget performance</Text>
      {budgets.map((budget) => {
        const budgetLines = lines.filter((l) => l.budgetId === budget.id);
        const linePlanned = budgetLines.reduce(
          (t, l) => t + (Number(l.plannedAmount) || 0),
          0,
        );
        const lineSpent = budgetLines.reduce(
          (t, l) => t + (Number(l.spentAmount) || 0),
          0,
        );
        const budgetSpent = Number(budget.spentAmount) || 0;
        // Expenditure linked to the budget but not to any line is
        // reported separately so line totals stay meaningful.
        const unallocatedSpend = Math.max(budgetSpent - lineSpent, 0);
        const pct =
          (Number(budget.amount) || 0) > 0
            ? Math.min(100, ((Number(budget.spentAmount) || 0) / Number(budget.amount)) * 100)
            : 0;
        return (
          <Stack key={budget.id} space="space.050">
            <Inline spread="space-between" alignBlock="center">
              <Text size="small">
                {safeText(budget.name || budget.title || budget.id, 60)}
                {budget.fiscalYear ? ` · FY${safeText(String(budget.fiscalYear), 10)}` : ""}
              </Text>
              <Text size="small" color="color.text.subtle">
                {money(budget.spentAmount, budget.currency)} / {money(budget.amount, budget.currency)}
              </Text>
            </Inline>
            <ProgressBar progress={pct} />
            {budgetLines.length ? (
              <Text size="small" color="color.text.subtle">
                {budgetLines.length} line{budgetLines.length === 1 ? "" : "s"} · planned{" "}
                {money(linePlanned, budget.currency)} · spent {money(lineSpent, budget.currency)}
                {unallocatedSpend > 0
                  ? ` · unallocated ${money(unallocatedSpend, budget.currency)}`
                  : ""}
              </Text>
            ) : null}
          </Stack>
        );
      })}
    </Stack>
  );
}
