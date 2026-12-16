import React, { useState } from "react";
import { Button, Inline, SectionMessage, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { formatDate, normaliseError, safeText, useApiList } from "../shared/ui";
import NegotiationHistory from "./NegotiationHistory";

const CTR = "/modules/contracts-transfers-registration";

function money(value, currency) {
  if (value === null || value === undefined) return "—";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return safeText(String(value), 30);
  return `${currency || ""} ${amount.toLocaleString()}`.trim();
}

/**
 * TransferDetailPanel is the specialised expanded-row view for a
 * transfer: fee and payment terms, sell-on percentage, loan fee and
 * wage contribution, milestone checklist, plus negotiation history.
 * Registration and work-permit tracking surfaces the linked records
 * already held by the module.
 */
export default function TransferDetailPanel({ row, reload }) {
  const [error, setError] = useState("");
  const { items: registrations } = useApiList(`${CTR}/registrations`, {
    pageSize: 100,
  });
  const { items: permits } = useApiList(`${CTR}/work-permits`, {
    pageSize: 100,
  });

  const playerRegs = registrations.filter((r) => r.playerId === row.playerId);
  const playerPermits = permits.filter((p) => p.playerId === row.playerId);
  const milestones = Array.isArray(row.milestones) ? row.milestones : [];

  async function toggleMilestone(index) {
    const next = milestones.map((m, i) =>
      i === index ? { ...m, done: !m.done } : m,
    );
    setError("");
    try {
      await apiRequest(`${CTR}/transfers/${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        body: { milestones: next },
      });
      reload?.();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  const facts = [
    ["Player", row.playerName || row.playerId],
    ["Other club", row.otherClub],
    ["Direction", row.direction],
    ["Transfer fee", money(row.transferFee, row.currency)],
    ["Currency", row.currency],
    ["Payment terms", row.paymentTerms],
    ["Sell-on %", row.sellOnPercent],
    ["Loan fee", money(row.loanFee, row.currency)],
    ["Wage contribution %", row.wageContributionPercent],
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
              {safeText(String(value), 200)}
            </Text>
          ))}
      </Stack>

      {milestones.length ? (
        <Stack space="space.050">
          <Text size="small" weight="semibold">Milestones</Text>
          {milestones.map((m, i) => (
            <Inline key={i} space="space.100" alignBlock="center">
              <Button
                appearance="subtle"
                onClick={() => void toggleMilestone(i)}
              >
                {m.done ? "Done" : "Pending"}
              </Button>
              <Text size="small">
                {safeText(String(m.label || m.title || m.description || `Milestone ${i + 1}`), 120)}
              </Text>
            </Inline>
          ))}
        </Stack>
      ) : null}

      <Stack space="space.050">
        <Text size="small" weight="semibold">Registration &amp; work permits</Text>
        {playerRegs.length === 0 && playerPermits.length === 0 ? (
          <Text size="small" color="color.text.subtle">
            No registration or permit records for this player yet.
          </Text>
        ) : (
          <>
            {playerRegs.map((r) => (
              <Text key={r.id} size="small">
                Registration: {safeText(r.title || r.competition || r.id, 80)} ·{" "}
                {safeText(r.status || "", 20)}
                {r.dueOn ? ` · due ${formatDate(r.dueOn)}` : ""}
              </Text>
            ))}
            {playerPermits.map((p) => (
              <Text key={p.id} size="small">
                Work permit: {safeText(p.title || p.permitType || p.id, 80)} ·{" "}
                {safeText(p.status || "", 20)}
                {p.expiresOn ? ` · expires ${formatDate(p.expiresOn)}` : ""}
              </Text>
            ))}
          </>
        )}
      </Stack>

      <NegotiationHistory
        basePath={`${CTR}/transfers/${encodeURIComponent(row.id)}/negotiations`}
      />
    </Stack>
  );
}
