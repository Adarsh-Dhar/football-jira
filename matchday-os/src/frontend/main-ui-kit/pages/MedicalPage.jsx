import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";
import { canSeeRecordsTab } from "../workflows/permissions";

import DepartmentPage from "../components/domain/DepartmentPage";
import MedicalWorkspace from "../components/medical/MedicalWorkspace";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const TABS = [
  { id: "workflow", label: "Injury workflow" },
  { id: "records", label: "All records" },
];

/**
 * Medical & Rehabilitation: the primary screen is the injury
 * workflow (dashboard + single-case lifecycle management); the
 * generic records view remains available as a secondary tab.
 */
export default function MedicalPage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState("workflow");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Medical &amp; Rehabilitation</Heading>
          <Text color="color.text.subtle">
            Injury cases, treatment and rehab progression, return-to-training
            and medical clearance.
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

      {tab === "workflow" ? (
        <MedicalWorkspace roles={props.roles} />
      ) : (
        <DepartmentPage
          pageId="medical"
          title="Medical & Rehabilitation"
          description="Injury cases, treatment and rehab progression, return-to-training and medical clearance."
          {...props}
        />
      )}
    </Stack>
  );
}
