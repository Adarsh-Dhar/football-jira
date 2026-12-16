import React from "react";
import { Stack, Text } from "@forge/react";

import { safeText } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

/**
 * AutomationRunDetail is the expanded view for an automation
 * workflow run: status, attempts, timing and the failure detail so
 * operators can diagnose failed executions.
 */
export default function AutomationRunDetail({ row }) {
  if (!row) return null;
  const fields = [
    ["Status", row.status],
    ["Rule", row.ruleTitle || row.ruleId],
    ["Subject", row.subjectTitle || row.subjectId],
    ["Attempts", row.attempts],
    ["Started", row.startedAt || row.createdAt],
    ["Finished", row.finishedAt],
  ];
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Text weight="semibold">{safeText(row.title, 200) || "Automation run"}</Text>
        <Stack space="space.025">
          {fields.map(([label, value]) =>
            value !== undefined && value !== null && value !== "" ? (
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
      {row.lastError ? (
        <Stack space="space.050">
          <Text size="small" weight="semibold" color="color.text.danger">
            Last error
          </Text>
          <Text size="small">{safeText(row.lastError, 2000)}</Text>
        </Stack>
      ) : null}
      {row.error ? (
        <Text size="small" color="color.text.danger">{safeText(row.error, 2000)}</Text>
      ) : null}
      {row.output || row.result ? (
        <Text size="small" color="color.text.subtle">
          {safeText(row.output || row.result, 2000)}
        </Text>
      ) : null}
    </Stack>
  );
}
