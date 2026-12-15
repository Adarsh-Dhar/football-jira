import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Finance: budgets, expenditure, invoices, purchase requests and reports. */
export default function FinancePage(props) {
  return (
    <DepartmentPage
      pageId="finance"
      title="Finance"
      description="Budgets, expenditure, invoices and purchase approvals."
      {...props}
    />
  );
}
