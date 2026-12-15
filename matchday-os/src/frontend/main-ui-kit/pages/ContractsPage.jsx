import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Contracts & Registration: contracts, renewals, transfers, loans, permits. */
export default function ContractsPage(props) {
  return (
    <DepartmentPage
      pageId="contracts"
      title="Contracts & Registration"
      description="Player contracts, competition registrations, loans, transfers and work permits."
      {...props}
    />
  );
}
