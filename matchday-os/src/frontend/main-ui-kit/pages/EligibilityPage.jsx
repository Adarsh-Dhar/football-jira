import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Eligibility: checks, suspensions, appeals, restrictions and alerts. */
export default function EligibilityPage(props) {
  return (
    <DepartmentPage
      pageId="eligibility"
      title="Eligibility & Suspensions"
      description="Eligibility checks, suspensions, appeals and squad alerts."
      {...props}
    />
  );
}
