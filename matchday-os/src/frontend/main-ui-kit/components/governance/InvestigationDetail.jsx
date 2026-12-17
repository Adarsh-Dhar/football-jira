import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { safeText } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

/**
 * InvestigationDetail is the dedicated case view for ethics
 * investigations. It shows the case header, status, lead and a
 * confidentiality notice. Evidence is attached through the queue's
 * attachment panel and every transition is permission-gated
 * server-side — this panel only renders what the API returns.
 */
export default function InvestigationDetail({ row: record }) {
  if (!record) return null;
  const fields = [
    ["Case ref", record.caseRef],
    ["Type", record.investigationType || record.type],
    ["Status", record.status],
    ["Lead", record.leadName || record.leadId],
    ["Subject", record.subjectName || record.subjectId],
    ["Opened", record.openedAt || record.createdAt],
    ["Due", record.dueOn || record.dueAt],
    ["Closed", record.closedAt],
  ];
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Text weight="semibold">{safeText(record.title, 200) || "Investigation"}</Text>
        <Inline space="space.100" alignBlock="center">
          {record.status ? <StatusBadge status={record.status} /> : null}
          <Text size="small" color="color.text.subtle">
            Restricted — visible to authorised investigators only.
          </Text>
        </Inline>
      </Stack>
      <Stack space="space.100">
        {fields.map(([label, value]) =>
          value ? (
            <Inline key={label} space="space.100" alignBlock="center">
              <Box xcss={{ minWidth: "80px" }}>
                <Text size="small" color="color.text.subtle">
                  {label}
                </Text>
              </Box>
              <Text size="small">{safeText(String(value), 200)}</Text>
            </Inline>
          ) : null,
        )}
      </Stack>
      {record.summary || record.description || record.findings ? (
        <Text size="small">{safeText(record.summary || record.description || record.findings, 2000)}</Text>
      ) : null}
    </Stack>
  );
}
