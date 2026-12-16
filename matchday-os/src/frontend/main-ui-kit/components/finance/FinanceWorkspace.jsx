import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const FIN = "/modules/finance-budgets-club-expenditure";

/**
 * FinanceWorkspace: the operational money queues - budgets,
 * purchase requests awaiting decision, invoices moving through
 * approval to paid, expense reports and suppliers. An invoice is
 * only ever marked paid through an explicit status transition;
 * there is no separate payment ledger yet.
 */
export default function FinanceWorkspace() {
  return (
    <DepartmentWorkspace
      title="Finance"
      subtitle="Budgets, purchase requests, invoices, expenses and supplier spend."
      queues={[
        {
          title: "Budgets",
          path: `${FIN}/budgets`,
          fields: [
            { key: "name", label: "Budget" },
            { key: "period", label: "Period" },
            { key: "allocatedAmount", label: "Allocated" },
            { key: "spentAmount", label: "Spent" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft"] },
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
            { label: "Approve", status: "approved", primary: true, when: ["submitted", "pending", "draft"] },
            { label: "Reject", status: "rejected", when: ["submitted", "pending", "draft"] },
            { label: "Order", status: "ordered", when: ["approved"] },
          ],
        },
        {
          title: "Invoices",
          path: `${FIN}/invoices`,
          fields: [
            { key: "invoiceNumber", label: "Invoice" },
            { key: "amount", label: "Amount" },
            { key: "dueOn", label: "Due" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["received", "submitted", "pending"] },
            { label: "Mark paid", status: "paid", when: ["approved"] },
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
            { label: "Approve", status: "approved", primary: true, when: ["submitted", "pending"] },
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
  );
}
