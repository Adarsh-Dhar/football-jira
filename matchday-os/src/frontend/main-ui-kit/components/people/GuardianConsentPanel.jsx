import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText } from "../shared/ui";

/**
 * GuardianConsentPanel is the specialised expanded-row view for a
 * guardian consent record: consent type, purpose, validity window
 * and review/withdrawal state as stored by the academy module.
 */
export default function GuardianConsentPanel({ row }) {
  const facts = [
    ["Consent type", row.consentType],
    ["Purpose", row.purpose],
    ["Status", row.status],
    ["Valid until", row.validUntil ? formatDate(row.validUntil) : null],
    ["Granted on", row.grantedOn || row.createdAt ? formatDate(row.grantedOn || row.createdAt) : null],
    ["Withdrawn on", row.withdrawnOn ? formatDate(row.withdrawnOn) : null],
    ["Player", row.playerName || row.playerId],
    ["Guardian", row.guardianName || row.guardianId],
  ];

  return (
    <Stack space="space.100">
      {facts
        .filter(([, value]) => value !== null && value !== undefined && value !== "")
        .map(([label, value]) => (
          <Text key={label} size="small">
            <Text color="color.text.subtle">{label}: </Text>
            {safeText(String(value), 200)}
          </Text>
        ))}
    </Stack>
  );
}
