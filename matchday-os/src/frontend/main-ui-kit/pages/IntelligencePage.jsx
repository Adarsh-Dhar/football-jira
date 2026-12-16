import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import IntelligenceWorkspace from "../components/intelligence/IntelligenceWorkspace";

/** Intelligence: dedicated operational workspace primary; generic records secondary. */
export default function IntelligencePage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="intelligence"
      title="Intelligence"
      description="AI briefings, recommendations, automation rules and approvals."
      workspace={IntelligenceWorkspace}
      {...props}
    />
  );
}
