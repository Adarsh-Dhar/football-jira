import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";
import { canSeeRecordsTab } from "../workflows/permissions";

import DepartmentPage from "../components/domain/DepartmentPage";
import RecruitmentWorkspace from "../components/recruitment/RecruitmentWorkspace";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const TABS = [
  { id: "pipeline", label: "Players" },
  { id: "records", label: "All records" },
];

/**
 * SCOUT DESK Players page: the primary screen is the player
 * pipeline and profile workflow; the generic records view remains
 * as an admin-only secondary tab.
 */
export default function RecruitmentPage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState("pipeline");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Players</Heading>
          <Text color="color.text.subtle">
            Player database and recruitment pipeline: profiles, scouting
            reports and recruitment decisions.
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

      {tab === "pipeline" ? (
        <RecruitmentWorkspace initialTargetId={props.targetId} roles={props.roles} />
      ) : (
        <DepartmentPage
          pageId="recruitment"
          title="Scouting records"
          description="Scouting assignments, reports, shortlists and trial records."
          {...props}
        />
      )}
    </Stack>
  );
}
