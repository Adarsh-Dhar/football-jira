import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import ContractDetailPanel from "./ContractDetailPanel";
import TransferDetailPanel from "./TransferDetailPanel";

const CTR = "/modules/contracts-transfers-registration";

const PLAYER_ENTITY = {
  module: "squad-player-coordination",
  resource: "players",
  labelKey: "fullName",
};
const CONTRACT_ENTITY = {
  module: "contracts-transfers-registration",
  resource: "contracts",
  labelKey: "title",
};
const WINDOW_ENTITY = {
  module: "contracts-transfers-registration",
  resource: "transfer-windows",
  labelKey: "title",
};
const AGENT_ENTITY = {
  module: "contracts-transfers-registration",
  resource: "agents",
  labelKey: "title",
};

/**
 * ContractsWorkspace: the contract lifecycle queues - active
 * contracts, pending renewals, loans, transfers, registrations,
 * obligations, agents and transfer windows - with specialised detail
 * panels, async entity selectors and approve/reject transitions.
 * Approvals go through each resource's dedicated endpoint so shared
 * approvals resolve and decision records are written; full CRUD
 * stays on the records tab.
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
            { key: "weeklySalary", label: "Weekly salary" },
          ],
          search: { placeholder: "Search contracts…" },
          filters: [
            {
              key: "status",
              label: "Status",
              options: [
                { label: "Draft", value: "draft" },
                { label: "Approved", value: "approved" },
                { label: "Active", value: "active" },
                { label: "Expired", value: "expired" },
                { label: "Rejected", value: "rejected" },
              ],
            },
          ],
          detailComponent: ContractDetailPanel,
          create: {
            label: "New contract",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
              },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "expiresOn", label: "Expires on", type: "date" },
              { key: "weeklySalary", label: "Weekly salary", type: "number" },
              { key: "currency", label: "Currency", placeholder: "GBP" },
              { key: "signingBonus", label: "Signing bonus", type: "number" },
              { key: "performanceBonus", label: "Performance bonus", type: "number" },
              {
                key: "agentId",
                label: "Agent",
                type: "entity",
                entity: AGENT_ENTITY,
              },
              { key: "releaseClause", label: "Release clause", type: "textarea" },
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
              { key: "weeklySalary", label: "Weekly salary", type: "number" },
              { key: "currency", label: "Currency" },
              { key: "signingBonus", label: "Signing bonus", type: "number" },
              { key: "performanceBonus", label: "Performance bonus", type: "number" },
              { key: "releaseClause", label: "Release clause", type: "textarea" },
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
              {
                key: "contractId",
                label: "Contract",
                type: "entity",
                entity: CONTRACT_ENTITY,
                required: true,
              },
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
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
              },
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
            { key: "transferFee", label: "Fee" },
          ],
          search: { placeholder: "Search transfers…" },
          filters: [
            {
              key: "status",
              label: "Status",
              options: [
                { label: "Negotiating", value: "negotiating" },
                { label: "Approved", value: "approved" },
                { label: "Completed", value: "completed" },
                { label: "Cancelled", value: "cancelled" },
                { label: "Rejected", value: "rejected" },
              ],
            },
          ],
          detailComponent: TransferDetailPanel,
          create: {
            label: "New transfer",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
              },
              { key: "otherClub", label: "Other club" },
              {
                key: "direction",
                label: "Direction",
                type: "select",
                options: [
                  { label: "Incoming", value: "in" },
                  { label: "Outgoing", value: "out" },
                  { label: "Loan in", value: "loan-in" },
                  { label: "Loan out", value: "loan-out" },
                ],
              },
              {
                key: "windowId",
                label: "Window",
                type: "entity",
                entity: WINDOW_ENTITY,
              },
              { key: "transferFee", label: "Transfer fee", type: "number" },
              { key: "currency", label: "Currency", placeholder: "GBP" },
              { key: "paymentTerms", label: "Payment terms" },
              { key: "sellOnPercent", label: "Sell-on %", type: "number" },
              { key: "loanFee", label: "Loan fee", type: "number" },
              {
                key: "wageContributionPercent",
                label: "Wage contribution %",
                type: "number",
              },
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
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
              },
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
              {
                key: "contractId",
                label: "Contract",
                type: "entity",
                entity: CONTRACT_ENTITY,
              },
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
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
              },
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
