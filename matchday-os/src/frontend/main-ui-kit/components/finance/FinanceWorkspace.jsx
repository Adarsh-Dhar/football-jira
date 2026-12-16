import React from "react";
import { Stack } from "@forge/react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import InvoicePayments from "./InvoicePayments";

const FIN = "/modules/finance-budgets-club-expenditure";

/**
 * FinanceWorkspace: the operational money queues - budgets,
 * purchase requests awaiting decision, invoices moving through
 * approval to paid, expense reports and suppliers. Approvals go
 * through each resource's dedicated approve/reject endpoints so
 * the backend resolves the shared approval and writes decision
 * records; invoices reach 'paid' only via the payment ledger in
 * InvoicePayments - never a status PATCH.
 */
export default function FinanceWorkspace() {
  return (
    <Stack space="space.300">
      <DepartmentWorkspace
        title="Finance"
        subtitle="Budgets, purchase requests, invoices, expenses and supplier spend."
        queues={[
          {
            title: "Budgets",
            path: `${FIN}/budgets`,
            fields: [
              { key: "name", label: "Budget" },
              { key: "fiscalYear", label: "Fiscal year" },
              { key: "amount", label: "Allocated" },
              { key: "spentAmount", label: "Spent" },
            ],
            actions: [
              {
                label: "Approve",
                method: "POST",
                endpoint: "approve",
                primary: true,
                when: ["draft"],
              },
              {
                label: "Reject",
                method: "POST",
                endpoint: "reject",
                danger: true,
                when: ["draft"],
              },
            ],
          },
          {
            title: "Purchase requests",
            path: `${FIN}/purchase-requests`,
            fields: [
              { key: "title", label: "Request" },
              { key: "amount", label: "Amount" },
            ],
            actions: [
              {
                label: "Approve",
                method: "POST",
                endpoint: "approve",
                primary: true,
                when: ["submitted", "pending", "draft"],
              },
              {
                label: "Reject",
                method: "POST",
                endpoint: "reject",
                danger: true,
                when: ["submitted", "pending", "draft"],
              },
              { label: "Order", status: "ordered", when: ["approved"] },
            ],
          },
          {
            title: "Invoices",
            path: `${FIN}/invoices`,
            fields: [
              { key: "invoiceRef", label: "Invoice" },
              { key: "amount", label: "Amount" },
              { key: "amountPaid", label: "Paid" },
              { key: "outstandingAmount", label: "Outstanding" },
              { key: "dueOn", label: "Due" },
            ],
            actions: [
              {
                label: "Approve",
                method: "POST",
                endpoint: "approve",
                primary: true,
                when: ["received", "submitted", "pending"],
              },
              {
                label: "Reject",
                method: "POST",
                endpoint: "reject",
                danger: true,
                when: ["received", "submitted", "pending"],
              },
              { label: "Dispute", status: "disputed", when: ["received", "approved"] },
            ],
          },
          {
            title: "Expense reports",
            path: `${FIN}/expense-reports`,
            fields: [
              { key: "title", label: "Report" },
              { key: "amount", label: "Amount" },
            ],
            actions: [
              {
                label: "Approve",
                method: "POST",
                endpoint: "approve",
                primary: true,
                when: ["submitted", "pending"],
              },
              {
                label: "Reject",
                method: "POST",
                endpoint: "reject",
                danger: true,
                when: ["submitted", "pending"],
              },
              { label: "Reimburse", status: "reimbursed", when: ["approved"] },
            ],
          },
          {
            title: "Suppliers",
            path: `${FIN}/suppliers`,
            fields: [
              { key: "name", label: "Supplier" },
              { key: "category", label: "Category" },
            ],
            actions: [
              { label: "Activate", status: "active", when: ["inactive", "draft", "pending"] },
            ],
          },
        ]}
      />
      <InvoicePayments />
    </Stack>
  );
}
