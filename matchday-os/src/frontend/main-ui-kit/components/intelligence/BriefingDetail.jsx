import React from "react";
import { Stack, Text } from "@forge/react";

import { safeText } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

/**
 * BriefingDetail is the expanded view for a generated management
 * briefing: period, status and the briefing body.
 */
export default function BriefingDetail({ row }) {
  if (!row) return null;
  const fields = [
    ["Period", row.periodOn || row.period],
    ["Status", row.status],
    ["Generated", row.generatedAt || row.createdAt],
    ["Audience", row.audience],
  ];
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Text weight="semibold">{safeText(row.title, 200) || "Briefing"}</Text>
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
      {row.content || row.body || row.summary ? (
        <Text size="small">{safeText(row.content || row.body || row.summary, 4000)}</Text>
      ) : (
        <Text size="small" color="color.text.subtle">
          Briefing content has not been generated yet.
        </Text>
      )}
    </Stack>
  );
}
