import React from "react";
import { Box, Heading, Stack, Text, xcss } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const softPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.150",
});

function safeText(value, max = 70) {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function pendingItems(dashboard) {
  const sources = [
    ["notifications", dashboard.notifications],
    ["briefings", dashboard.briefings],
  ];
  const rows = [];
  for (const [kind, source] of sources) {
    if (!source?.available) continue;
    for (const item of (source.items || []).slice(0, 5)) {
      const status = String(item.status || "").toLowerCase();
      if (["pending", "draft", "unread", "requested", "submitted"].includes(status)) {
        rows.push({
          key: `${kind}-${item.id}`,
          title: safeText(item.title || item.name, 60),
          kind: kind === "notifications" ? "Notification" : "Briefing",
          status: item.status,
        });
      }
    }
  }
  return rows.slice(0, 8);
}

/**
 * PendingApprovals aggregates records awaiting a decision across the
 * command-centre sources the dashboard already loads.
 */
export default function PendingApprovals({ dashboard = {} }) {
  const rows = pendingItems(dashboard);

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">Pending decisions</Heading>
        {rows.length === 0 ? (
          <Text color="color.text.subtle" size="small">Nothing is waiting for a decision.</Text>
        ) : (
          rows.map((row) => (
            <Box key={row.key} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Text weight="semibold">{row.title}</Text>
                <Text size="small" color="color.text.subtle">{row.kind}</Text>
                <StatusBadge status={row.status} />
              </Stack>
            </Box>
          ))
        )}
      </Stack>
    </Box>
  );
}
