import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import FinanceWorkspace from "../components/finance/FinanceWorkspace";

/** Finance: dedicated operational workspace primary; generic records secondary. */
export default function FinancePage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="finance"
      title="Finance"
      description="Bbudgets, purchase requests, suppliers, invoices and expense approvals."
      workspace={FinanceWorkspace}
      {...props}
    />
  );
}
