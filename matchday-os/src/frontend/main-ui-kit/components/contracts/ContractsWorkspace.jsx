import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const CTR = "/modules/contracts-transfers-registration";

/**
 * ContractsWorkspace: the contract lifecycle queues - active
 * contracts, pending renewals, loans, transfers, registrations,
 * obligations, agents and transfer windows - with create/edit
 * forms and approve/reject transitions where the backend supports
 * them. Approvals go through each resource's dedicated endpoint so
 * shared approvals resolve and decision records are written; full
 * CRUD stays on the records tab.
 */
export default function ContractsWorkspace() {
  return (
    <DepartmentWorkspace
      title="Contracts"
      subtitle="Contract lifecycle, renewals, loans, transfers, registrations, obligations and work permits."
      queues={[
        {
          title: "Contracts",
          path: `${CTR}/contracts`,
          fields: [
            { key: "title", label: "Contract" },
            { key: ["playerName", "playerId"], label: "Player" },
            { key: "startsOn", label: "Starts" },
            { key: "expiresOn", label: "Expires" },
          ],
          create: {
            label: "New contract",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "playerId", label: "Player ID" },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "expiresOn", label: "Expires on", type: "date" },
              { key: "documentKey", label: "Document reference" },
            ],
          },
          edit: {
            label: "Edit contract",
            endpoint: "",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "expiresOn", label: "Expires on", type: "date" },
              { key: "documentKey", label: "Document reference" },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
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
          create: {
            label: "New renewal",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "contractId", label: "Contract ID" },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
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
          create: {
            label: "New loan",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "playerId", label: "Player ID" },
              { key: "otherClub", label: "Other club" },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "endsOn", label: "Ends on", type: "date" },
            ],
          },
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
          create: {
            label: "New transfer",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "playerId", label: "Player ID" },
              { key: "otherClub", label: "Other club" },
              { key: "direction", label: "Direction" },
              { key: "windowId", label: "Window ID" },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["negotiating"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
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
          create: {
            label: "New registration",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "playerId", label: "Player ID" },
              { key: "competition", label: "Competition" },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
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
          title: "Contract obligations",
          path: `${CTR}/obligations`,
          fields: [
            { key: "title", label: "Obligation" },
            { key: "obligationType", label: "Type" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "New obligation",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "contractId", label: "Contract ID" },
              { key: "obligationType", label: "Type" },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
          actions: [
            { label: "Mark met", status: "met", primary: true, when: ["pending"] },
            { label: "Mark lapsed", status: "lapsed", danger: true, when: ["pending"] },
          ],
        },
        {
          title: "Agents",
          path: `${CTR}/agents`,
          fields: [
            { key: "title", label: "Agent" },
            { key: "agency", label: "Agency" },
            { key: "contact", label: "Contact" },
          ],
          create: {
            label: "New agent",
            fields: [
              { key: "title", label: "Name", required: true },
              { key: "agency", label: "Agency" },
              { key: "contact", label: "Contact" },
            ],
          },
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["inactive"] },
            { label: "Deactivate", status: "inactive", danger: true, when: ["active"] },
          ],
        },
        {
          title: "Transfer windows",
          path: `${CTR}/transfer-windows`,
          fields: [
            { key: "title", label: "Window" },
            { key: "opensOn", label: "Opens" },
            { key: "closesOn", label: "Closes" },
          ],
          create: {
            label: "New window",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "opensOn", label: "Opens on", type: "date" },
              { key: "closesOn", label: "Closes on", type: "date" },
            ],
          },
          actions: [
            { label: "Open", status: "open", primary: true, when: ["upcoming"] },
            { label: "Close", status: "closed", when: ["open", "upcoming"] },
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
          create: {
            label: "New permit",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "playerId", label: "Player ID" },
              { key: "permitType", label: "Permit type" },
              { key: "expiresOn", label: "Expires on", type: "date" },
            ],
          },
          actions: [
            { label: "Grant", status: "granted", primary: true, when: ["pending"] },
            { label: "Refuse", status: "refused", danger: true, when: ["pending"] },
          ],
        },
      ]}
    />
  );
}
