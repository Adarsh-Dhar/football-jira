import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { LoadingOrError, formatDate, safeText, useApiList } from "../shared/ui";

const FIN = "/modules/finance-budgets-club-expenditure";

function money(value, currency) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return `${currency || ""} ${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`.trim();
}

/**
 * SupplierDetail is the specialised expanded-row view for a supplier:
 * contact details, invoice history with paid/outstanding totals and
 * expenditure records attributed to the supplier.
 */
export default function SupplierDetail({ row }) {
  const invoices = useApiList(`${FIN}/invoices`, { pageSize: 100 });

  const supplierInvoices = invoices.items.filter((i) => i.supplierId === row.id);
  const invoiced = supplierInvoices.reduce((t, i) => t + (Number(i.amount) || 0), 0);
  const outstanding = supplierInvoices.reduce(
    (t, i) => t + (Number(i.outstandingAmount) || Number(i.amount) || 0),
    0,
  );

  return (
    <Stack space="space.150">
      <LoadingOrError loading={invoices.loading} error={invoices.error} />
      <Stack space="space.050">
        {[
          ["Category", row.category],
          ["Contact", row.contactName],
          ["Email", row.contactEmail],
          ["Status", row.status],
        ]
          .filter(([, v]) => v)
          .map(([label, value]) => (
            <Text key={label} size="small">
              <Text color="color.text.subtle">{label}: </Text>
              {safeText(String(value), 120)}
            </Text>
          ))}
      </Stack>
      <Stack space="space.050">
        <Text size="small" weight="semibold">
          Invoices ({supplierInvoices.length}) · {money(invoiced, supplierInvoices[0]?.currency)} invoiced ·{" "}
          {money(outstanding, supplierInvoices[0]?.currency)} outstanding
        </Text>
        {supplierInvoices.length === 0 ? (
          <Text size="small" color="color.text.subtle">No invoices for this supplier.</Text>
        ) : (
          supplierInvoices.slice(0, 10).map((inv) => (
            <Inline key={inv.id} space="space.100" alignBlock="center">
              <Text size="small">{safeText(inv.invoiceRef || inv.id, 40)}</Text>
              <Text size="small" color="color.text.subtle">
                {money(inv.amount, inv.currency)} · {safeText(inv.status || "", 20)}
                {inv.dueOn ? ` · due ${formatDate(inv.dueOn)}` : ""}
              </Text>
            </Inline>
          ))
        )}
      </Stack>
    </Stack>
  );
}
