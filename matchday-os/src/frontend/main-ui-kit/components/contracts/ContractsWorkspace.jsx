import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const CTR = "/modules/contracts-transfers-registration";

/**
 * ContractsWorkspace: the contract lifecycle queues - active
 * contracts, pending renewals, loans, transfers, registrations and
 * work permits - with approve/reject transitions where the backend
 * supports them. Approvals go through each resource's dedicated
 * endpoint so shared approvals resolve and decision records are
 * written; full CRUD stays on the records tab.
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
            { key: ["playerName", "playerId"], label: "Player" },
            { key: "expiresOn", label: "Expires" },
          ],
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            { label: "Activate", status: "active", when: ["approved"] },
          ],
        },
        {
          title: "Renewals",
          path: `${CTR}/renewals`,
          fields: [
            { key: "title", label: "Renewal" },
            { key: "dueOn", label: "Due" },
          ],
          actions: [
            { label: "Agree", status: "agreed", primary: true, when: ["open"] },
            { label: "Decline", status: "declined", danger: true, when: ["open"] },
          ],
        },
        {
          title: "Loans",
          path: `${CTR}/loans`,
          fields: [
            { key: "title", label: "Loan" },
            { key: ["playerName", "playerId"], label: "Player" },
            { key: "otherClub", label: "Club" },
            { key: "endsOn", label: "Ends" },
          ],
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["proposed"] },
            { label: "End", status: "ended", when: ["proposed", "active"] },
          ],
        },
        {
          title: "Transfers",
          path: `${CTR}/transfers`,
          fields: [
            { key: "title", label: "Transfer" },
            { key: ["playerName", "playerId"], label: "Player" },
            { key: "otherClub", label: "Club" },
            { key: "direction", label: "Direction" },
          ],
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["negotiating"],
            },
            { label: "Complete", status: "completed", when: ["approved"] },
            { label: "Cancel", status: "cancelled", danger: true, when: ["negotiating", "approved"] },
          ],
        },
        {
          title: "Registrations",
          path: `${CTR}/registrations`,
          fields: [
            { key: "title", label: "Registration" },
            { key: ["playerName", "playerId"], label: "Player" },
            { key: "competition", label: "Competition" },
            { key: "dueOn", label: "Due" },
          ],
          actions: [
            {
              label: "Submit",
              method: "POST",
              endpoint: "submit",
              primary: true,
              when: ["pending"],
            },
            { label: "Register", status: "registered", when: ["submitted"] },
            { label: "Reject", status: "rejected", danger: true, when: ["submitted", "pending"] },
          ],
        },
        {
          title: "Work permits",
          path: `${CTR}/work-permits`,
          fields: [
            { key: "title", label: "Permit" },
            { key: ["playerName", "playerId"], label: "Player" },
            { key: "permitType", label: "Type" },
            { key: "expiresOn", label: "Expires" },
          ],
          actions: [
            { label: "Grant", status: "granted", primary: true, when: ["pending"] },
            { label: "Refuse", status: "refused", danger: true, when: ["pending"] },
          ],
        },
      ]}
    />
  );
}
