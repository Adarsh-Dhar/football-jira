import React from "react";
import ModulePage from "../components/ModulePage";

/** Finance: budgets, purchase requests, invoices, expenses, approvals. */
export default function FinancePage(props) {
  return <ModulePage pageId="finance" {...props} />;
}
