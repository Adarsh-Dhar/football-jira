import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { safeText } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

/**
 * BoardReportViewer is the dedicated detail view for board
 * reports: period, status, content reference and any stored
 * summary. Distribution stays behind board-report permissions.
 */
export default function BoardReportViewer({ row: record }) {
  if (!record) return null;
  const fields = [
    ["Period", `${record.periodStart || "?"} → ${record.periodEnd || "?"}`],
    ["Status", record.status],
    ["Content", record.contentRef],
    ["Author", record.authorName || record.authorId || record.createdBy],
    ["Finalised", record.finalisedAt || record.updatedAt],
  ];
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Text weight="semibold">{safeText(record.title, 200) || "Board report"}</Text>
        {record.status ? <StatusBadge status={record.status} /> : null}
      </Stack>
      <Stack space="space.100">
        {fields.map(([label, value]) =>
          value && value !== "? → ?" ? (
            <Inline key={label} space="space.100" alignBlock="center">
              <Box xcss={{ minWidth: "90px" }}>
                <Text size="small" color="color.text.subtle">
                  {label}
                </Text>
              </Box>
              <Text size="small">{safeText(String(value), 300)}</Text>
            </Inline>
          ) : null,
        )}
      </Stack>
      {record.summary || record.content ? (
        <Text size="small">{safeText(record.summary || record.content, 3000)}</Text>
      ) : (
        <Text size="small" color="color.text.subtle">
          Report content is referenced by {safeText(record.contentRef || "its document key", 120)}.
        </Text>
      )}
    </Stack>
  );
}
