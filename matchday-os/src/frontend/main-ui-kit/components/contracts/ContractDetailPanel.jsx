import React, { useState } from "react";
import { Button, Inline, SectionMessage, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { Field, formatDate, normaliseError, safeText } from "../shared/ui";
import NegotiationHistory from "./NegotiationHistory";
import ContractRenewalPanel from "./ContractRenewalPanel";

const CTR = "/modules/contracts-transfers-registration";

function money(value, currency) {
  if (value === null || value === undefined) return "—";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return safeText(String(value), 30);
  return `${currency || ""} ${amount.toLocaleString()}`.trim();
}

/**
 * ContractDetailPanel is the specialised expanded-row view for a
 * contract record: full commercial terms (weekly salary, bonuses,
 * release clause, agent), document reference, renewal shortcut and
 * the negotiation history for the contract.
 */
export default function ContractDetailPanel({ row, reload }) {
  const [error, setError] = useState("");

  const facts = [
    ["Player", row.playerName || row.playerId],
    ["Starts", row.startsOn],
    ["Expires", row.expiresOn],
    ["Weekly salary", money(row.weeklySalary, row.currency)],
    ["Currency", row.currency],
    ["Signing bonus", money(row.signingBonus, row.currency)],
    ["Performance bonus", money(row.performanceBonus, row.currency)],
    ["Release clause", row.releaseClause],
    ["Agent", row.agentId],
    ["Document", row.documentKey],
    ["Rejection reason", row.rejectionReason],
  ];

  return (
    <Stack space="space.150">
      {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
      <Stack space="space.050">
        {facts
          .filter(([, value]) => value !== null && value !== undefined && value !== "")
          .map(([label, value]) => (
            <Text key={label} size="small">
              <Text color="color.text.subtle">{label}: </Text>
              {label === "Starts" || label === "Expires"
                ? formatDate(value)
                : safeText(String(value), 200)}
            </Text>
          ))}
      </Stack>
      <ContractRenewalPanel contract={row} onCreated={reload} />
      <NegotiationHistory
        basePath={`${CTR}/contracts/${encodeURIComponent(row.id)}/negotiations`}
      />
    </Stack>
  );
}
