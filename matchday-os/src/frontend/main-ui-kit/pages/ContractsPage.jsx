import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import ContractsWorkspace from "../components/contracts/ContractsWorkspace";

/** Contracts: dedicated operational workspace primary; generic records secondary. */
export default function ContractsPage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="contracts"
      title="Contracts"
      description="Contracts, renewals, loans, transfers, registrations, work permits and obligations."
      workspace={ContractsWorkspace}
      {...props}
    />
  );
}
