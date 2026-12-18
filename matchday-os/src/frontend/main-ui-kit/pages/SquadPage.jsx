import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";
import { canSeeRecordsTab } from "../workflows/permissions";

import SquadBoard from "../components/squad/SquadBoard";
import Player360 from "../components/player/Player360";
import ModulePage from "../components/ModulePage";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const TABS = [
  { id: "board", label: "Squad management" },
  { id: "player", label: "Player 360" },
  { id: "records", label: "All records" },
];

/**
 * Squad page: dedicated squad-management experiences (positional
 * depth chart and Player 360) plus the generic module records view.
 * Tabs are a simple controlled switcher - UI Kit Tabs are
 * positional-only and cannot be driven from child components.
 */
export default function SquadPage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState(props.playerId ? "player" : "board");
  const [playerId, setPlayerId] = useState(props.playerId || null);

  function openPlayer(id) {
    setPlayerId(id);
    setTab("player");
  }

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Squad</Heading>
          <Text color="color.text.subtle">
            Depth chart, player profiles and squad records.
          </Text>
        </Stack>
      </Box>

      {tabs.length > 1 ? (
      <Inline space="space.100">
        {tabs.map((t) => (
          <Button
            key={t.id}
            appearance={tab === t.id ? "primary" : "subtle"}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </Inline>
      ) : null}

      {tab === "board" ? <SquadBoard onOpenPlayer={openPlayer} /> : null}
      {tab === "player" ? (
        <Player360 initialPlayerId={playerId} roles={props.roles} />
      ) : null}
      {tab === "records" ? <ModulePage pageId="squad" {...props} /> : null}
    </Stack>
  );
}
