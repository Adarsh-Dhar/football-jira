import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";
import { canSeeRecordsTab } from "../workflows/permissions";

import DepartmentPage from "../components/domain/DepartmentPage";
import TrainingWorkspace from "../components/training/TrainingWorkspace";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const TABS = [
  { id: "workspace", label: "Training workspace" },
  { id: "records", label: "All records" },
];

/**
 * Training: session builder, drill library and squad attendance
 * register as the primary workflow, with the generic module records
 * view kept as a secondary tab.
 */
export default function TrainingPage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState("workspace");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Training</Heading>
          <Text color="color.text.subtle">
            Session plans, drill library, attendance, fitness testing,
            GPS imports, athlete mappings and workload monitoring.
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
        <TrainingWorkspace roles={props.roles} />
      ) : (
        <DepartmentPage
          pageId="training"
          title="Training"
          description="Session builder overview, drill library, attendance, training groups and performance records."
          {...props}
        />
      )}
    </Stack>
  );
}
