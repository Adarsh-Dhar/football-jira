import React, { useState } from "react";
import {
  Box,
  Button,
  Inline,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  SectionMessage,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const FIN = "/modules/finance-budgets-club-expenditure";
const REPORTS_PATH = `${FIN}/expense-reports`;

const PAYMENT_METHODS = [
  { label: "Bank transfer", value: "bank_transfer" },
  { label: "Card", value: "card" },
  { label: "Cash", value: "cash" },
  { label: "Other", value: "other" },
];

function outstandingOf(report) {
  const total = Number(report.total ?? 0);
  const reimbursed = Number(report.amountReimbursed ?? 0);
  return Math.max(total - reimbursed, 0);
}

/**
 * ExpenseReimbursementPanel is the reimbursement ledger surface: it
 * lists approved expense reports with an outstanding balance,
 * records reimbursements (full or partial) through
 * POST /expense-reports/:id/reimbursements, and shows each report's
 * reimbursement history. A report only reaches 'reimbursed' when its
 * outstanding amount reaches zero through recorded transactions -
 * never a status edit.
 */
export default function ExpenseReimbursementPanel() {
  const reports = useApiList(`${REPORTS_PATH}?status=approved`, {
    pageSize: 100,
  });
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState("");

  const reimbursable = reports.items.filter(
    (r) => r.status === "approved" && Number(r.total ?? 0) > 0,
  );

  async function openHistory(report) {
    setSelected(report);
    setHistory(null);
    setHistoryLoading(true);
    setError("");
    try {
      const payload = await apiRequest(
        `${REPORTS_PATH}/${encodeURIComponent(report.id)}/reimbursements`,
      );
      setHistory(payload);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setHistoryLoading(false);
    }
  }

  function openModal(report) {
    setSelected(report);
    setAmount(String(outstandingOf(report)));
    setMethod("bank_transfer");
    setReference("");
    setPaidOn("");
    setModalOpen(true);
  }

  async function recordReimbursement() {
    if (!selected) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a positive reimbursement amount.");
      return;
    }
    setBusy("reimburse");
    setError("");
    try {
      await apiRequest(
        `${REPORTS_PATH}/${encodeURIComponent(selected.id)}/reimbursements`,
        {
          method: "POST",
          body: {
            amount: value,
            currency: selected.currency,
            method,
            ...(reference.trim() ? { reference: reference.trim() } : {}),
            ...(paidOn ? { paidOn } : {}),
          },
        },
      );
      setModalOpen(false);
      reports.reload();
      await openHistory(selected);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <Panel
      title="Expense reimbursements"
      subtitle="Pay approved expense reports, track partial reimbursements and outstanding balances."
    >
      <LoadingOrError loading={reports.loading} error={reports.error} />
      {error ? (
        <SectionMessage appearance="warning">{error}</SectionMessage>
      ) : null}

      {reimbursable.length === 0 && !reports.loading ? (
        <Text size="small" color="color.text.subtle">
          No approved expense reports awaiting reimbursement.
        </Text>
      ) : (
        <Stack space="space.100">
          {reimbursable.map((report) => (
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
                    {Number(report.total ?? 0).toLocaleString()}{" "}
                    {report.currency ?? ""} total ·{" "}
                    {Number(report.amountReimbursed ?? 0).toLocaleString()}{" "}
                    {report.currency ?? ""} reimbursed ·{" "}
                    {outstandingOf(report).toLocaleString()}{" "}
                    {report.currency ?? ""} outstanding
                  </Text>
                </Stack>
                <Inline space="space.100" alignBlock="center">
                  <Button
                    appearance="subtle"
                    onClick={() => void openHistory(report)}
                  >
                    History
                  </Button>
                  <Button
                    appearance="primary"
                    isDisabled={outstandingOf(report) <= 0}
                    onClick={() => openModal(report)}
                  >
                    Reimburse
                  </Button>
                </Inline>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}

      {selected ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.100">
            <Text size="small" weight="semibold">
              Reimbursement history - {safeText(selected.title, 60)}
            </Text>
            {historyLoading ? (
              <LoadingOrError loading error="" />
            ) : history ? (
              <>
                <Text size="small" color="color.text.subtle">
                  Outstanding:{" "}
                  {Number(history.expenseReport?.outstandingAmount ?? 0).toLocaleString()}{" "}
                  {history.expenseReport?.currency ?? selected.currency ?? ""} · Status:{" "}
                  {history.expenseReport?.reimbursementStatus ?? selected.status}
                </Text>
                {(history.reimbursements?.data ?? []).length === 0 ? (
                  <Text size="small" color="color.text.subtle">
                    No reimbursements recorded yet.
                  </Text>
                ) : (
                  (history.reimbursements?.data ?? []).map((r) => (
                    <Inline
                      key={r.id}
                      spread="space-between"
                      alignBlock="center"
                    >
                      <Text size="small">
                        {Number(r.amount).toLocaleString()} {r.currency ?? ""}{" "}
                        · {r.method} · {formatDate(r.paidOn)}
                        {r.reference ? ` · ref ${r.reference}` : ""}
                      </Text>
                      <StatusBadge status={r.status} />
                    </Inline>
                  ))
                )}
              </>
            ) : null}
          </Stack>
        </Box>
      ) : null}

      <ModalTransition>
        {modalOpen ? (
          <Modal onClose={() => setModalOpen(false)} width="small">
            <ModalHeader>
              <ModalTitle>
                Reimburse - {selected ? safeText(selected.title, 40) : ""}
              </ModalTitle>
            </ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Text size="small" color="color.text.subtle">
                  Currency: {selected?.currency ?? "unassigned"} · Outstanding:{" "}
                  {selected ? outstandingOf(selected).toLocaleString() : ""}
                </Text>
                <Field label="Amount">
                  <Textfield
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </Field>
                <Field label="Method">
                  <Select
                    options={PAYMENT_METHODS}
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  />
                </Field>
                <Field label="Reference (optional)">
                  <Textfield
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Bank reference / transaction id"
                  />
                </Field>
                <Field label="Payment date (optional)">
                  <Textfield
                    value={paidOn}
                    onChange={(e) => setPaidOn(e.target.value)}
                    placeholder="YYYY-MM-DD"
                  />
                </Field>
              </Stack>
            </ModalBody>
            <ModalFooter>
              <Button
                appearance="subtle"
                onClick={() => setModalOpen(false)}
                isDisabled={busy !== ""}
              >
                Cancel
              </Button>
              <Button
                appearance="primary"
                isDisabled={busy !== ""}
                onClick={() => void recordReimbursement()}
              >
                {busy === "reimburse" ? "Recording…" : "Record reimbursement"}
              </Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Panel>
  );
}
