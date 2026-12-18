import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";
import { canSeeRecordsTab } from "../workflows/permissions";

import DepartmentPage from "../components/domain/DepartmentPage";
import PerformanceWorkspace from "../components/performance/PerformanceWorkspace";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const TABS = [
  { id: "workspace", label: "Performance workspace" },
  { id: "records", label: "All records" },
];

/**
 * Performance: the primary screen is the real GPS import
 * pipeline, athlete mappings, fitness testing and the workload
 * dashboard; the generic records view remains as a secondary tab.
 */
export default function PerformancePage(props) {
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(props.roles));
  const [tab, setTab] = useState("workspace");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Performance</Heading>
          <Text color="color.text.subtle">
            GPS data import, athlete mappings, fitness testing and workload
            monitoring.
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
        <PerformanceWorkspace />
      ) : (
        <DepartmentPage
          pageId="performance"
          title="Performance"
          description="GPS imports, training load, workload alerts and fitness testing."
          {...props}
        />
      )}
    </Stack>
  );
}
