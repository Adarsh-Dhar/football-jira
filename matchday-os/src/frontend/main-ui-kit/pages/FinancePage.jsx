import React from "react";
import DomainPage from "../components/domain/DomainPage";

const FIN = "/modules/finance-budgets-club-expenditure";

/** Finance: budgets, expenditures, invoices, purchase requests. */
export default function FinancePage(props) {
  return (
    <DomainPage
      pageId="finance"
      title="Finance"
      description="Budgets, expenditure, invoices and purchase approvals."
      panels={[
        {
          title: "Budgets",
          path: `${FIN}/budgets?pageSize=25`,
          columns: [
            { key: "name", label: "Budget" },
            { key: ["fiscalYear", "amount"], label: "FY / amount" },
            { key: "currency", label: "Currency" },
          ],
        },
        {
          title: "Budget lines",
          path: `${FIN}/budget-lines?pageSize=25`,
          columns: [
            { key: "category", label: "Category" },
            { key: "plannedAmount", label: "Planned" },
          ],
        },
        {
          title: "Expenditures",
          path: `${FIN}/expenditures?pageSize=25`,
          columns: [
            { key: "category", label: "Category" },
            { key: "amount", label: "Amount" },
            { key: "incurredOn", label: "Date" },
          ],
        },
        {
          title: "Invoices",
          path: `${FIN}/invoices?pageSize=25`,
          columns: [
            { key: "invoiceRef", label: "Ref" },
            { key: "amount", label: "Amount" },
            { key: "dueOn", label: "Due" },
          ],
        },
        {
          title: "Purchase requests",
          path: `${FIN}/purchase-requests?pageSize=25`,
          columns: [
            { key: "title", label: "Request" },
            { key: "amount", label: "Amount" },
          ],
        },
        {
          title: "Fine-fund ledger",
          path: `${FIN}/fine-fund-ledger?pageSize=25`,
          columns: [
            { key: "fineRef", label: "Ref" },
            { key: "entryType", label: "Type" },
            { key: "amount", label: "Amount" },
          ],
        },
      ]}
      {...props}
    />
  );
}
