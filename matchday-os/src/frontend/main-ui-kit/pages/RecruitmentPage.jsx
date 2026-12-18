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
  { id: "pipeline", label: "Recruitment pipeline" },
  { id: "records", label: "All records" },
];

/**
 * Recruitment & Scouting: the primary screen is the pipeline and
 * candidate workflow; the generic records view remains as a
 * secondary tab.
 */
export default function RecruitmentPage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState("pipeline");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Recruitment &amp; Scouting</Heading>
          <Text color="color.text.subtle">
            Talent pipeline, scouting reports, trials, due diligence,
            medicals and sign-off approvals.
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
        <RecruitmentWorkspace initialTargetId={props.targetId} />
      ) : (
        <DepartmentPage
          pageId="recruitment"
          title="Recruitment & Scouting"
          description="Scouting assignments, reports, shortlists and trial pipeline."
          {...props}
        />
      )}
    </Stack>
  );
}
