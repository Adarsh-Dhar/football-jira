import React from "react";
import ModulePage from "../components/ModulePage";

/** Contracts: contracts, renewals, loans, transfers, registrations, permits. */
export default function ContractsPage(props) {
  return <ModulePage pageId="contracts" {...props} />;
}
