import React from "react";
import { Stack, Text } from "@forge/react";

import { safeText } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";
import RecommendationEvidence from "./RecommendationEvidence";

/**
 * RecommendationDetail is the expanded view for an AI
 * recommendation: the rationale, decision state and the verified
 * evidence set retrieved from the server.
 */
export default function RecommendationDetail({ row }) {
  if (!row) return null;
  const fields = [
    ["Category", row.category],
    ["Status", row.status],
    ["Priority", row.priority],
    ["Created", row.createdAt],
    ["Decided", row.decidedAt],
  ];
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Text weight="semibold">{safeText(row.title, 200) || "Recommendation"}</Text>
        <Stack space="space.025">
          {fields.map(([label, value]) =>
            value ? (
              <Text key={label} size="small">
                <Text color="color.text.subtle">
                  {label}:{" "}
                </Text>
                {label === "Status" ? <StatusBadge status={value} /> : safeText(String(value), 200)}
              </Text>
            ) : null,
          )}
        </Stack>
      </Stack>
      {row.explanation || row.rationale ? (
        <Text size="small">{safeText(row.explanation || row.rationale, 2000)}</Text>
      ) : null}
      {row.suggestedAction || row.action ? (
        <Text size="small" color="color.text.subtle">
          Suggested action: {safeText(row.suggestedAction || row.action, 500)}
        </Text>
      ) : null}
      <RecommendationEvidence suggestionId={row.id} />
    </Stack>
  );
}
