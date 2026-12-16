import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import GovernanceWorkspace from "../components/governance/GovernanceWorkspace";

/** Governance: dedicated operational workspace primary; generic records secondary. */
export default function GovernancePage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="governance"
      title="Governance"
      description="Policies, declarations, compliance, investigations and risk."
      workspace={GovernanceWorkspace}
      {...props}
    />
  );
}
