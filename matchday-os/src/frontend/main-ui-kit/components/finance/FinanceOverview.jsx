import React from "react";
import { Inline, ProgressBar, SectionMessage, Stack, Text } from "@forge/react";

import { LoadingOrError, Panel, safeText, useApiList } from "../shared/ui";

const FIN = "/modules/finance-budgets-club-expenditure";

function money(value, currency) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return `${currency || ""} ${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`.trim();
}

function sum(rows, key) {
  return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
}

/**
 * FinanceOverview is the budget-versus-actual dashboard panel: total
 * allocated, spent and remaining across budgets, open invoice
 * exposure, pending purchase commitments and expense-report totals.
 * All figures are computed client-side from the real list endpoints.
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
  const allocated = sum(budgetRows, "amount");
  const spent = sum(budgetRows, "spentAmount");
  const remaining = allocated - spent;
  const openInvoices = invoices.items.filter((i) =>
    ["received", "submitted", "pending", "approved"].includes(i.status),
  );
  const invoiceExposure = sum(openInvoices, "outstandingAmount") || sum(openInvoices, "amount");
  const pendingPurchases = purchases.items.filter((p) =>
    ["submitted", "pending", "approved"].includes(p.status),
  );
  const purchaseCommitments = sum(pendingPurchases, "amount");
  const expenseTotal = sum(expenses.items, "total");

  const utilisation = allocated > 0 ? Math.min(100, (spent / allocated) * 100) : 0;

  return (
    <Panel
      title="Finance overview"
      subtitle="Budget position, invoice exposure and pending commitments."
    >
      <LoadingOrError loading={loading} error={error} />
      {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
      {!loading ? (
        <Stack space="space.150">
          <Stack space="space.050">
            <Inline spread="space-between" alignBlock="center">
              <Text size="small" weight="semibold">Budget utilisation</Text>
              <Text size="small">{utilisation.toFixed(0)}%</Text>
            </Inline>
            <ProgressBar progress={utilisation} />
          </Stack>
          <Inline shouldWrap space="space.200">
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">Allocated</Text>
              <Text weight="semibold">{money(allocated)}</Text>
            </Stack>
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">Spent</Text>
              <Text weight="semibold">{money(spent)}</Text>
            </Stack>
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">Remaining</Text>
              <Text weight="semibold">{money(remaining)}</Text>
            </Stack>
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">Open invoices</Text>
              <Text weight="semibold">{money(invoiceExposure)}</Text>
            </Stack>
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">Pending purchases</Text>
              <Text weight="semibold">{money(purchaseCommitments)}</Text>
            </Stack>
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">Expense reports</Text>
              <Text weight="semibold">{money(expenseTotal)}</Text>
            </Stack>
          </Inline>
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
