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
 * SquadSummary lists the most recent squad player records from the
 * dashboard payload for the Management screen.
 */
export default function SquadSummary({ dashboard = {} }) {
  const players = dashboard.players?.available ? dashboard.players.items || [] : [];

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">Squad snapshot</Heading>
        {!dashboard.players?.available ? (
          <Text color="color.text.subtle" size="small">Squad data is not accessible for this account.</Text>
        ) : players.length === 0 ? (
          <Text color="color.text.subtle" size="small">No squad players recorded yet.</Text>
        ) : (
          players.slice(0, 6).map((player, index) => (
            <Box key={player.id || index} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Text weight="semibold">{safeText(player.fullName || player.name, 48)}</Text>
                <Text size="small" color="color.text.subtle">
                  {[player.position, player.squadNumber ? `#${player.squadNumber}` : null].filter(Boolean).join(" · ") || "First team"}
                </Text>
                {player.status ? <StatusBadge status={player.status} /> : null}
              </Stack>
            </Box>
          ))
        )}
      </Stack>
    </Box>
  );
}
