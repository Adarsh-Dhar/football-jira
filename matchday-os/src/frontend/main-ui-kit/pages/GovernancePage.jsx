import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Governance: policies, calendar, board reports and organisation structure. */
export default function GovernancePage(props) {
  return (
    <DepartmentPage
      pageId="governance"
      title="Governance"
      description="Policies, governance calendar, board reports and organisation structure."
      {...props}
    />
  );
}
