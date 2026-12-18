import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";
import { canSeeRecordsTab } from "../workflows/permissions";

import MatchweekWorkspace from "../components/matchweek/MatchweekWorkspace";
import TeamSelectionBoard from "../components/selection/TeamSelectionBoard";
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
  { id: "workspace", label: "Matchweek" },
  { id: "selection", label: "Team selection" },
  { id: "records", label: "All records" },
];

/**
 * Matchweek page: the preparation workspace, the interactive team
 * selection board, and the generic module records view.
 */
export default function MatchweekPage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState("workspace");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Matchweek</Heading>
          <Text color="color.text.subtle">
            Fixture readiness, team selection and matchweek records.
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

      {tab === "workspace" ? (
        <MatchweekWorkspace roles={props.roles} />
      ) : null}
      {tab === "selection" ? (
        <TeamSelectionBoard roles={props.roles} />
      ) : null}
      {tab === "records" ? <ModulePage pageId="matchweek" {...props} /> : null}
    </Stack>
  );
}
