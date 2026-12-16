import React from "react";
import { Stack } from "@forge/react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import InvoicePayments from "./InvoicePayments";
import ExpenseReimbursementPanel from "./ExpenseReimbursementPanel";
import FinancialReportViewer from "./FinancialReportViewer";
import FinanceOverview from "./FinanceOverview";
import SupplierDetail from "./SupplierDetail";

const FIN = "/modules/finance-budgets-club-expenditure";

const BUDGET_ENTITY = {
  module: "finance-budgets-club-expenditure",
  resource: "budgets",
  labelKey: "name",
};
const BUDGET_LINE_ENTITY = {
  module: "finance-budgets-club-expenditure",
  resource: "budget-lines",
  labelKey: "category",
};
const SUPPLIER_ENTITY = {
  module: "finance-budgets-club-expenditure",
  resource: "suppliers",
  labelKey: "name",
};
const DEPARTMENT_ENTITY = {
  module: "department-management",
  resource: "departments",
  labelKey: "name",
};

/**
 * FinanceWorkspace: the operational money queues - budgets and
 * budget lines, purchase requests awaiting decision, invoices
 * moving through approval to paid, expenditure, expense reports,
 * financial reports, the fine-fund ledger and suppliers.
 * Approvals go through each resource's dedicated approve/reject
 * endpoints so the backend resolves the shared approval and writes
 * decision records; invoices reach 'paid' only via the payment
 * ledger in InvoicePayments - never a status PATCH.
 */
export default function FinanceWorkspace() {
  return (
    <Stack space="space.300">
      <DepartmentWorkspace
        title="Finance"
        subtitle="Budgets, purchase requests, invoices, expenditure, reports and supplier spend."
        panels={[<FinanceOverview key="overview" />]}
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
            create: {
              label: "New budget",
              fields: [
                { key: "name", label: "Name", required: true },
                { key: "fiscalYear", label: "Fiscal year", required: true },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "currency", label: "Currency", required: true, placeholder: "GBP" },
                {
                  key: "departmentId",
                  label: "Department",
                  type: "entity",
                  entity: DEPARTMENT_ENTITY,
                },
              ],
            },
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
              { label: "Close", status: "closed", when: ["approved"] },
            ],
          },
          {
            title: "Budget lines",
            path: `${FIN}/budget-lines`,
            fields: [
              { key: "category", label: "Category" },
              { key: "plannedAmount", label: "Planned" },
              { key: "spentAmount", label: "Spent" },
            ],
            create: {
              label: "New budget line",
              fields: [
                {
                  key: "budgetId",
                  label: "Budget",
                  type: "entity",
                  entity: BUDGET_ENTITY,
                  required: true,
                },
                { key: "category", label: "Category", required: true },
                { key: "plannedAmount", label: "Planned amount", type: "number", required: true },
              ],
            },
          },
          {
            title: "Purchase requests",
            path: `${FIN}/purchase-requests`,
            fields: [
              { key: "title", label: "Request" },
              { key: "amount", label: "Amount" },
              { key: "currency", label: "Currency" },
            ],
            create: {
              label: "New purchase request",
              fields: [
                { key: "title", label: "Title", required: true },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "requesterId", label: "Requester ID" },
                {
                  key: "budgetId",
                  label: "Budget",
                  type: "entity",
                  entity: BUDGET_ENTITY,
                },
                { key: "currency", label: "Currency", placeholder: "GBP (required when no budget is linked)" },
              ],
            },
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
              { key: "currency", label: "Currency" },
              { key: "amountPaid", label: "Paid" },
              { key: "outstandingAmount", label: "Outstanding" },
              { key: "dueOn", label: "Due" },
            ],
            create: {
              label: "New invoice",
              fields: [
                { key: "invoiceRef", label: "Invoice ref", required: true },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "currency", label: "Currency", required: true, placeholder: "GBP" },
                { key: "supplierId", label: "Supplier", type: "entity", entity: SUPPLIER_ENTITY },
                { key: "dueOn", label: "Due on", type: "date" },
              ],
            },
            edit: {
              label: "Edit invoice",
              fields: [
                { key: "invoiceRef", label: "Invoice ref", required: true },
                { key: "amount", label: "Amount", type: "number" },
                { key: "currency", label: "Currency" },
                { key: "dueOn", label: "Due on", type: "date" },
              ],
            },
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
            title: "Expenditure",
            path: `${FIN}/expenditures`,
            fields: [
              { key: "category", label: "Category" },
              { key: "amount", label: "Amount" },
              { key: "incurredOn", label: "Incurred" },
            ],
            create: {
              label: "Record expenditure",
              fields: [
                { key: "category", label: "Category", required: true },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "incurredOn", label: "Incurred on", type: "date" },
                { key: "matchweekRef", label: "Matchweek ref" },
                {
                  key: "budgetId",
                  label: "Budget",
                  type: "entity",
                  entity: BUDGET_ENTITY,
                },
                {
                  key: "budgetLineId",
                  label: "Budget line",
                  type: "entity",
                  entity: BUDGET_LINE_ENTITY,
                },
              ],
            },
          },
          {
            title: "Expense reports",
            path: `${FIN}/expense-reports`,
            fields: [
              { key: "title", label: "Report" },
              { key: "total", label: "Total" },
              { key: "currency", label: "Currency" },
            ],
            create: {
              label: "New expense report",
              fields: [
                { key: "title", label: "Title", required: true },
                { key: "submitterId", label: "Submitter ID", required: true },
                { key: "total", label: "Total", type: "number" },
                { key: "currency", label: "Currency", required: true, placeholder: "GBP" },
              ],
            },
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
              // Reimbursement happens only through the ledger in
              // ExpenseReimbursementPanel - never a status PATCH.
            ],
          },
          {
            title: "Financial reports",
            path: `${FIN}/financial-reports`,
            subtitle: "Generated position and performance reports.",
            fields: [
              { key: "title", label: "Report" },
              { key: "periodStart", label: "From" },
              { key: "periodEnd", label: "To" },
            ],
            create: {
              label: "Request report",
              fields: [
                { key: "title", label: "Title", required: true },
                { key: "periodStart", label: "Period start", type: "date" },
                { key: "periodEnd", label: "Period end", type: "date" },
              ],
            },
            actions: [
              {
                label: "Generate",
                method: "POST",
                endpoint: "generate",
                primary: true,
                when: ["requested", "generated"],
              },
            ],
          },
          {
            title: "Fine-fund ledger",
            path: `${FIN}/fine-fund-ledger`,
            fields: [
              { key: "entryType", label: "Type" },
              { key: "amount", label: "Amount" },
              { key: "description", label: "Description" },
            ],
            create: {
              label: "New ledger entry",
              fields: [
                { key: "entryType", label: "Entry type", required: true },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "description", label: "Description" },
                { key: "fineRef", label: "Fine ref" },
              ],
            },
          },
          {
            title: "Suppliers",
            path: `${FIN}/suppliers`,
            detailComponent: SupplierDetail,
            fields: [
              { key: "name", label: "Supplier" },
              { key: "category", label: "Category" },
              { key: "contactEmail", label: "Email" },
            ],
            create: {
              label: "New supplier",
              fields: [
                { key: "name", label: "Name", required: true },
                { key: "category", label: "Category" },
                { key: "contactName", label: "Contact name" },
                { key: "contactEmail", label: "Contact email" },
              ],
            },
            edit: {
              label: "Edit supplier",
              fields: [
                { key: "name", label: "Name", required: true },
                { key: "category", label: "Category" },
                { key: "contactName", label: "Contact name" },
                { key: "contactEmail", label: "Contact email" },
              ],
            },
            actions: [
              { label: "Activate", status: "active", when: ["inactive"] },
              { label: "Deactivate", status: "inactive", danger: true, when: ["active"] },
            ],
          },
        ]}
      />
      <InvoicePayments />
      <ExpenseReimbursementPanel />
      <FinancialReportViewer />
    </Stack>
  );
}
