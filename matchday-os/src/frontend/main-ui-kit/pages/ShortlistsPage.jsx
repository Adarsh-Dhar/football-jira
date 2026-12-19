import React from "react";

import DepartmentPage from "../components/domain/DepartmentPage";

/**
 * SCOUT DESK Shortlists destination. Renders the existing recruitment
 * resource section(s) declared for page id "shortlists" in
 * workflows/workflow-catalog.js; no separate data system.
 */
export default function ShortlistsPage(props) {
  return (
    <DepartmentPage
      pageId="shortlists"
      title="Shortlists"
      description="Recruitment targets and comparisons."
      {...props}
    />
  );
}
