import React, { useEffect, useState } from "react";
import { Inline, ProgressBar, SectionMessage, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { LoadingOrError, Panel, normaliseError, safeText } from "../shared/ui";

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
 * purchase commitments and expense-report totals. All figures come
 * from the server-side /overview aggregate, which computes them in
 * PostgreSQL across every record - a club with more than a page of
 * invoices, budgets or expenses still gets correct totals, and a
 * GBP figure is never added to an INR one.
 */
export default function FinanceOverview() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    apiRequest(`${FIN}/overview`)
      .then((payload) => {
        if (!cancelled) {
          setOverview(payload?.data ?? payload ?? null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOverview(null);
          setError(normaliseError(err));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currencies = overview?.currencies ?? [];
  const needsReconciliation = overview?.needsReconciliation ?? 0;
  const budgets = overview?.budgets ?? [];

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
          {currencies.length === 0 && needsReconciliation === 0 ? (
            <Text size="small" color="color.text.subtle">
              No financial activity yet.
            </Text>
          ) : (
            currencies.map((row) => {
              const allocated = Number(row.allocated) || 0;
              const spent = Number(row.spent) || 0;
              const remaining = allocated - spent;
              const utilisation =
                allocated > 0 ? Math.min(100, (spent / allocated) * 100) : 0;
              return (
                <Stack key={row.currency} space="space.050">
                  <Inline spread="space-between" alignBlock="center">
                    <Text size="small" weight="semibold">
                      {`${row.currency} position`}
                    </Text>
                    <Text size="small">{utilisation.toFixed(0)}% utilised</Text>
                  </Inline>
                  <ProgressBar progress={utilisation} />
                  <Inline shouldWrap space="space.200">
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Allocated</Text>
                      <Text weight="semibold">{money(allocated, row.currency)}</Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Spent</Text>
                      <Text weight="semibold">{money(spent, row.currency)}</Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Remaining</Text>
                      <Text weight="semibold">{money(remaining, row.currency)}</Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Open invoices</Text>
                      <Text weight="semibold">
                        {money(row.openInvoices, row.currency)}
                      </Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Pending purchases</Text>
                      <Text weight="semibold">
                        {money(row.pendingPurchases, row.currency)}
                      </Text>
                    </Stack>
                    <Stack space="space.050">
                      <Text size="small" color="color.text.subtle">Expense reports</Text>
                      <Text weight="semibold">
                        {money(row.expenseReports, row.currency)}
                      </Text>
                    </Stack>
                  </Inline>
                </Stack>
              );
            })
          )}
          <BudgetPerformance budgets={budgets} />
        </Stack>
      ) : null}
    </Panel>
  );
}

/**
 * BudgetPerformance lists each budget with planned vs actual spend
 * per budget line category - the budget-line allocation view.
 * Budgets arrive from the overview aggregate with their lines and
 * spend already resolved server-side.
 */
export function BudgetPerformance({ budgets }) {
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
        const lines = budget.lines ?? [];
        const linePlanned = lines.reduce(
          (t, l) => t + (Number(l.planned) || 0),
          0,
        );
        const lineSpent = lines.reduce(
          (t, l) => t + (Number(l.spent) || 0),
          0,
        );
        const spent = Number(budget.spent) || 0;
        // Expenditure linked to the budget but not to any line is
        // reported separately so line totals stay meaningful.
        const unallocatedSpend =
          Number(budget.unallocatedSpend) || Math.max(spent - lineSpent, 0);
        const pct =
          (Number(budget.allocated) || 0) > 0
            ? Math.min(100, (spent / Number(budget.allocated)) * 100)
            : 0;
        return (
          <Stack key={budget.id} space="space.050">
            <Inline spread="space-between" alignBlock="center">
              <Text size="small">
                {safeText(budget.name || budget.id, 60)}
                {budget.fiscalYear ? ` · FY${safeText(String(budget.fiscalYear), 10)}` : ""}
              </Text>
              <Text size="small" color="color.text.subtle">
                {money(spent, budget.currency)} / {money(budget.allocated, budget.currency)}
              </Text>
            </Inline>
            <ProgressBar progress={pct} />
            {lines.length ? (
              <Text size="small" color="color.text.subtle">
                {lines.length} line{lines.length === 1 ? "" : "s"} · planned{" "}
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
