import React from "react";

import DepartmentPage from "../components/domain/DepartmentPage";

/**
 * SCOUT DESK Assignments destination. Renders the existing recruitment
 * resource section(s) declared for page id "assignments" in
 * workflows/workflow-catalog.js; no separate data system.
 */
export default function AssignmentsPage(props) {
  return (
    <DepartmentPage
      pageId="assignments"
      title="Assignments"
      description="Scout allocation and observation tasks."
      {...props}
    />
  );
}
