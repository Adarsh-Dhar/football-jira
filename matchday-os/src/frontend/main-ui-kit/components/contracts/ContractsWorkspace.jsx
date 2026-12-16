import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const CTR = "/modules/contracts-transfers-registration";

/**
 * ContractsWorkspace: the contract lifecycle queues - active
 * contracts, pending renewals, loans, transfers, registrations and
 * work permits - with approve/reject transitions where the backend
 * supports them. Full CRUD stays on the records tab.
 */
export default function ContractsWorkspace() {
  return (
    <DepartmentWorkspace
      title="Contracts"
      subtitle="Contract lifecycle, renewals, loans, transfers, registrations and work permits."
      queues={[
        {
          title: "Contracts",
          path: `${CTR}/contracts`,
          fields: [
            { key: "title", label: "Contract" },
            { key: ["playerName", "player_id"], label: "Player" },
            { key: "expiresOn", label: "Expires" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "submitted", "pending"] },
            { label: "Activate", status: "active", when: ["approved"] },
          ],
        },
        {
          title: "Renewals",
          path: `${CTR}/renewals`,
          fields: [
            { key: "title", label: "Renewal" },
            { key: "targetDate", label: "Target" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["open", "pending", "draft"] },
          ],
        },
        {
          title: "Loans & transfers",
          path: `${CTR}/loans`,
          fields: [
            { key: "title", label: "Loan" },
            { key: ["otherClub", "other_club"], label: "Club" },
            { key: "endsOn", label: "Ends" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["proposed", "pending", "negotiating", "draft"] },
            { label: "Activate", status: "active", when: ["approved"] },
          ],
        },
        {
          title: "Registrations",
          path: `${CTR}/registrations`,
          fields: [
            { key: "title", label: "Registration" },
            { key: "competition", label: "Competition" },
            { key: "dueOn", label: "Due" },
          ],
          actions: [
            { label: "Submit", status: "submitted", when: ["draft", "pending"] },
            { label: "Register", status: "registered", primary: true, when: ["submitted"] },
          ],
        },
        {
          title: "Work permits",
          path: `${CTR}/work-permits`,
          fields: [
            { key: "title", label: "Permit" },
            { key: "permitType", label: "Type" },
            { key: "expiresOn", label: "Expires" },
          ],
          actions: [
            { label: "Approve", status: "granted", primary: true, when: ["pending"] },
            { label: "Refuse", status: "refused", when: ["pending"] },
          ],
        },
      ]}
    />
  );
}
