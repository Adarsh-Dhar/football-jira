import React, { useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const FIN = "/modules/finance-budgets-club-expenditure";
const REPORTS_PATH = `${FIN}/financial-reports`;

function money(value) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n.toLocaleString() : "0";
}

function StatRow({ label, value }) {
  return (
    <Inline spread="space-between" alignBlock="center">
      <Text size="small" color="color.text.subtle">{label}</Text>
      <Text size="small">{value}</Text>
    </Inline>
  );
}

function Table({ title, columns, rows }) {
  if (!rows || rows.length === 0) return null;
  return (
    <Stack space="space.050">
      <Text size="small" weight="semibold">{title}</Text>
      {rows.slice(0, 15).map((row, index) => (
        <Inline key={index} spread="space-between" alignBlock="center">
          <Text size="small">
            {columns.map((c) => String(row[c.key] ?? "")).join(" · ")}
          </Text>
        </Inline>
      ))}
    </Stack>
  );
}

/**
 * FinancialReportViewer lists financial report requests, generates
 * the real report data through POST /financial-reports/:id/generate
 * and renders the computed position: budget versus actual,
 * expenditure by category, purchase commitments, invoice and
 * supplier totals, expense reports and department spend.
 */
export default function FinancialReportViewer() {
  const reports = useApiList(REPORTS_PATH, { pageSize: 50 });
  const [detail, setDetail] = useState(null); // { report, data }
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function openReport(report) {
    setDetail({ report, data: null });
    setLoadingDetail(true);
    setError("");
    try {
      const payload = await apiRequest(
        `${REPORTS_PATH}/${encodeURIComponent(report.id)}`,
      );
      setDetail({ report: payload.data ?? report, data: payload.data?.reportData ?? null });
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setLoadingDetail(false);
    }
  }

  async function generate(report) {
    setBusy(report.id);
    setError("");
    try {
      const payload = await apiRequest(
        `${REPORTS_PATH}/${encodeURIComponent(report.id)}/generate`,
        { method: "POST", body: {} },
      );
      reports.reload();
      setDetail({ report: payload.data, data: payload.data?.reportData ?? null });
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  const data = detail?.data;
  const summary = data?.summary;

  return (
    <Panel
      title="Financial reports"
      subtitle="Generate and review computed financial position reports."
    >
      <LoadingOrError loading={reports.loading} error={reports.error} />
      {error ? (
        <SectionMessage appearance="warning">{error}</SectionMessage>
      ) : null}

      {reports.items.length === 0 && !reports.loading ? (
        <Text size="small" color="color.text.subtle">
          No financial reports requested yet.
        </Text>
      ) : (
        <Stack space="space.100">
          {reports.items.map((report) => (
            <Box key={report.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center" shouldWrap>
                <Stack space="space.050">
                  <Inline space="space.100" alignBlock="center">
                    <Text size="small" weight="semibold">
                      {safeText(report.title, 60)}
                    </Text>
                    <StatusBadge status={report.status} />
                  </Inline>
                  <Text size="small" color="color.text.subtle">
                    {report.periodStart ?? "…"} → {report.periodEnd ?? "…"}
                    {report.generatedAt
                      ? ` · generated ${formatDate(report.generatedAt)}`
                      : ""}
                  </Text>
                </Stack>
                <Inline space="space.100" alignBlock="center">
                  {report.status === "generated" ? (
                    <Button
                      appearance="subtle"
                      onClick={() => void openReport(report)}
                    >
                      View
                    </Button>
                  ) : null}
                  <Button
                    appearance="primary"
                    isDisabled={busy !== ""}
                    onClick={() => void generate(report)}
                  >
                    {busy === report.id
                      ? "Generating…"
                      : report.status === "generated"
                        ? "Regenerate"
                        : "Generate"}
                  </Button>
                </Inline>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}

      {detail ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.150">
            <Text size="small" weight="semibold">
              {safeText(detail.report?.title ?? "Report", 60)}
            </Text>
            {loadingDetail ? (
              <LoadingOrError loading error="" />
            ) : data && summary ? (
              <>
                <StatRow label="Budget allocated" value={money(summary.budgetAllocated)} />
                <StatRow label="Budget expenditure" value={money(summary.budgetExpenditure)} />
                <StatRow label="Remaining budget" value={money(summary.remainingBudget)} />
                <StatRow label="Purchase commitments" value={money(summary.purchaseCommitments)} />
                <StatRow
                  label="Invoices (paid / unpaid)"
                  value={`${money(summary.invoicesPaid)} / ${money(summary.invoicesUnpaid)}`}
                />
                <StatRow label="Invoices outstanding" value={money(summary.invoicesOutstanding)} />
                <StatRow
                  label="Expense reports reimbursed"
                  value={money(summary.expenseReportsReimbursed)}
                />
                <StatRow label="Payments recorded" value={money(summary.paymentsRecorded)} />
                <StatRow label="Reimbursements paid" value={money(summary.reimbursementsPaid)} />

                <Table
                  title="Expenditure by category"
                  columns={[{ key: "category" }, { key: "total" }]}
                  rows={data.expenditureByCategory}
                />
                <Table
                  title="Purchase commitments"
                  columns={[{ key: "status" }, { key: "total" }]}
                  rows={data.purchaseCommitments}
                />
                <Table
                  title="Invoices by status"
                  columns={[{ key: "status" }, { key: "count" }, { key: "outstanding" }]}
                  rows={data.invoices?.byStatus}
                />
                <Table
                  title="Spend by supplier"
                  columns={[{ key: "supplier" }, { key: "invoices" }, { key: "total" }]}
                  rows={data.invoices?.bySupplier}
                />
                <Table
                  title="Department spend"
                  columns={[{ key: "departmentId" }, { key: "allocated" }, { key: "spent" }]}
                  rows={data.departmentSpend}
                />
              </>
            ) : (
              <Text size="small" color="color.text.subtle">
                This report has not been generated yet - use Generate to
                compute the financial position.
              </Text>
            )}
          </Stack>
        </Box>
      ) : null}
    </Panel>
  );
}
