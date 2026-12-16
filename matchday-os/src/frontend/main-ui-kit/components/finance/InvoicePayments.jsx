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
const INVOICES_PATH = `${FIN}/invoices`;

const PAYMENT_METHODS = [
  { label: "Bank transfer", value: "bank_transfer" },
  { label: "Card", value: "card" },
  { label: "Cash", value: "cash" },
  { label: "Cheque", value: "cheque" },
  { label: "Other", value: "other" },
];

function invoiceLabel(invoice) {
  return invoice.invoiceRef || invoice.id;
}

function outstandingOf(invoice) {
  if (invoice.outstandingAmount !== undefined && invoice.outstandingAmount !== null) {
    return Number(invoice.outstandingAmount);
  }
  const amount = Number(invoice.amount ?? 0);
  const paid = Number(invoice.amountPaid ?? 0);
  return Math.max(amount - paid, 0);
}

function paidOf(invoice) {
  if (invoice.amountPaid !== undefined && invoice.amountPaid !== null) {
    return Number(invoice.amountPaid);
  }
  return Number(invoice.amount ?? 0) - outstandingOf(invoice);
}

/**
 * InvoicePayments is the payment ledger surface: it lists invoices
 * that can still receive money, records payments (full or partial)
 * through POST /invoices/:id/payments, and shows each invoice's
 * payment history and outstanding balance. Invoices only reach
 * 'paid' through recorded payments - never a status edit.
 */
export default function InvoicePayments() {
  const invoices = useApiList(INVOICES_PATH, { pageSize: 100 });
  const [selected, setSelected] = useState(null); // invoice row
  const [history, setHistory] = useState(null); // { invoice, payments }
  const [historyLoading, setHistoryLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState("");

  const payable = invoices.items.filter((inv) =>
    ["approved", "partially_paid"].includes(inv.status),
  );

  async function openHistory(invoice) {
    setSelected(invoice);
    setHistory(null);
    setHistoryLoading(true);
    setError("");
    try {
      const payload = await apiRequest(
        `${INVOICES_PATH}/${encodeURIComponent(invoice.id)}/payments`,
      );
      setHistory(payload);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setHistoryLoading(false);
    }
  }

  function openPaymentModal(invoice) {
    setSelected(invoice);
    setAmount(String(outstandingOf(invoice)));
    setMethod("bank_transfer");
    setReference("");
    setPaidOn("");
    setModalOpen(true);
  }

  async function recordPayment() {
    if (!selected) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a positive payment amount.");
      return;
    }
    setBusy("pay");
    setError("");
    try {
      await apiRequest(
        `${INVOICES_PATH}/${encodeURIComponent(selected.id)}/payments`,
        {
          method: "POST",
          body: {
            amount: value,
            method,
            ...(reference.trim() ? { reference: reference.trim() } : {}),
            ...(paidOn ? { paidOn } : {}),
          },
        },
      );
      setModalOpen(false);
      invoices.reload();
      await openHistory(selected);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <Panel
      title="Invoice payments"
      subtitle="Record payments, track outstanding balances and reconcile invoices."
    >
      <LoadingOrError loading={invoices.loading} error={invoices.error} />
      {error ? (
        <SectionMessage appearance="warning">{error}</SectionMessage>
      ) : null}

      {payable.length === 0 && !invoices.loading ? (
        <Text size="small" color="color.text.subtle">
          No approved invoices awaiting payment.
        </Text>
      ) : (
        <Stack space="space.100">
          {payable.map((inv) => (
            <Box key={inv.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center" shouldWrap>
                <Stack space="space.050">
                  <Inline space="space.100" alignBlock="center">
                    <Text size="small" weight="semibold">
                      {safeText(invoiceLabel(inv), 60)}
                    </Text>
                    <StatusBadge status={inv.status} />
                  </Inline>
                  <Text size="small" color="color.text.subtle">
                    {Number(inv.amount ?? 0).toLocaleString()} total ·{" "}
                    {paidOf(inv).toLocaleString()} paid ·{" "}
                    {outstandingOf(inv).toLocaleString()} outstanding
                    {inv.dueOn ? ` · due ${inv.dueOn}` : ""}
                  </Text>
                </Stack>
                <Inline space="space.100" alignBlock="center">
                  <Button
                    appearance="subtle"
                    onClick={() => void openHistory(inv)}
                  >
                    History
                  </Button>
                  <Button
                    appearance="primary"
                    isDisabled={outstandingOf(inv) <= 0}
                    onClick={() => openPaymentModal(inv)}
                  >
                    Record payment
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
              Payment history - {safeText(invoiceLabel(selected), 60)}
            </Text>
            {historyLoading ? (
              <LoadingOrError loading error="" />
            ) : history ? (
              <>
                <Text size="small" color="color.text.subtle">
                  Outstanding:{" "}
                  {Number(history.invoice?.outstandingAmount ?? 0).toLocaleString()}{" "}
                  · Status: {history.invoice?.paymentStatus ?? selected.status}
                </Text>
                {(history.payments?.data ?? []).length === 0 ? (
                  <Text size="small" color="color.text.subtle">
                    No payments recorded yet.
                  </Text>
                ) : (
                  (history.payments?.data ?? []).map((p) => (
                    <Inline
                      key={p.id}
                      spread="space-between"
                      alignBlock="center"
                    >
                      <Text size="small">
                        {Number(p.amount).toLocaleString()} {p.currency ?? ""}{" "}
                        · {p.method} · {formatDate(p.paidOn)}
                        {p.reference ? ` · ref ${p.reference}` : ""}
                      </Text>
                      <StatusBadge status={p.status} />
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
                Record payment - {selected ? invoiceLabel(selected) : ""}
              </ModalTitle>
            </ModalHeader>
            <ModalBody>
              <Stack space="space.150">
                <Text size="small" color="color.text.subtle">
                  Outstanding:{" "}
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
                    placeholder="Bank reference / cheque number"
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
                onClick={() => void recordPayment()}
              >
                {busy === "pay" ? "Recording…" : "Record payment"}
              </Button>
            </ModalFooter>
          </Modal>
        ) : null}
      </ModalTransition>
    </Panel>
  );
}
