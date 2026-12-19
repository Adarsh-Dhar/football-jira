import React from "react";

import DepartmentPage from "../components/domain/DepartmentPage";

/**
 * SCOUT DESK Reports destination. Renders the existing recruitment
 * resource section(s) declared for page id "reports" in
 * workflows/workflow-catalog.js; no separate data system.
 */
export default function ReportsPage(props) {
  return (
    <DepartmentPage
      pageId="reports"
      title="Reports"
      description="Player evaluations and scouting reports."
      {...props}
    />
  );
}
