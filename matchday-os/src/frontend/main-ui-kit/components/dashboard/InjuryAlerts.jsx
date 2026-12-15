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

function safeText(value, max = 60) {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * InjuryAlerts surfaces open injury and suspension records from the
 * dashboard payload. Only non-sensitive fields (player name, status,
 * dates) are shown; clinical detail stays behind the Medical screen's
 * permission checks.
 */
export default function InjuryAlerts({ dashboard = {} }) {
  const injuries = dashboard.injuries?.available ? dashboard.injuries.items || [] : [];
  const suspensions = dashboard.suspensions?.available ? dashboard.suspensions.items || [] : [];

  const rows = [
    ...injuries.slice(0, 4).map((item) => ({
      key: `injury-${item.id}`,
      title: safeText(item.playerName || item.title || "Injury case", 48),
      subtitle: [item.bodyPart, item.occurredOn].filter(Boolean).join(" · "),
      status: item.status,
      kind: "Injury",
    })),
    ...suspensions.slice(0, 4).map((item) => ({
      key: `suspension-${item.id}`,
      title: safeText(item.playerName || item.title || "Suspension", 48),
      subtitle: [item.competition, item.matchesBanned ? `${item.matchesBanned} match(es)` : null].filter(Boolean).join(" · "),
      status: item.status,
      kind: "Suspension",
    })),
  ].slice(0, 8);

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">Medical & eligibility alerts</Heading>
        {!dashboard.injuries?.available && !dashboard.suspensions?.available ? (
          <Text color="color.text.subtle" size="small">Medical data is not accessible for this account.</Text>
        ) : rows.length === 0 ? (
          <Text color="color.text.subtle" size="small">No open injuries or suspensions.</Text>
        ) : (
          rows.map((row) => (
            <Box key={row.key} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Text weight="semibold">{row.title}</Text>
                <Text size="small" color="color.text.subtle">{row.kind}{row.subtitle ? ` · ${row.subtitle}` : ""}</Text>
                {row.status ? <StatusBadge status={row.status} /> : null}
              </Stack>
            </Box>
          ))
        )}
      </Stack>
    </Box>
  );
}
