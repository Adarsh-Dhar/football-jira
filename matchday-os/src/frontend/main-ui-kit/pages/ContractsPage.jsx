import React from "react";
import DomainPage from "../components/domain/DomainPage";

const CTR = "/modules/contracts-transfers-registration";

/** Contracts: contracts, registrations, loans, transfers, permits. */
export default function ContractsPage(props) {
  return (
    <DomainPage
      pageId="contracts"
      title="Contracts & Registration"
      description="Player contracts, competition registrations, loans, transfers and work permits."
      panels={[
        {
          title: "Contracts",
          path: `${CTR}/contracts?pageSize=25`,
          columns: [
            { key: "title", label: "Contract" },
            { key: "expiresOn", label: "Expires" },
          ],
        },
        {
          title: "Registrations",
          path: `${CTR}/registrations?pageSize=25`,
          columns: [
            { key: "title", label: "Registration" },
            { key: "dueOn", label: "Due" },
          ],
        },
        {
          title: "Transfer windows",
          path: `${CTR}/transfer-windows?pageSize=25`,
          columns: [
            { key: "title", label: "Window" },
            { key: "opensOn", label: "Opens" },
            { key: "closesOn", label: "Closes" },
          ],
        },
        {
          title: "Work permits",
          path: `${CTR}/work-permits?pageSize=25`,
          columns: [
            { key: "permitType", label: "Type" },
            { key: "expiresOn", label: "Expires" },
          ],
        },
        {
          title: "Loans",
          path: `${CTR}/loans?pageSize=25`,
          columns: [
            { key: "title", label: "Loan" },
            { key: "otherClub", label: "Club" },
            { key: "endsOn", label: "Ends" },
          ],
        },
        {
          title: "Transfers",
          path: `${CTR}/transfers?pageSize=25`,
          columns: [
            { key: "title", label: "Transfer" },
            { key: "opensOn", label: "Opens" },
          ],
        },
      ]}
      {...props}
    />
  );
}
