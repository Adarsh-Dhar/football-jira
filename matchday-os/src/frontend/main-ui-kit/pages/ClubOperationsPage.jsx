import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";

import SharedOpsWorkspace from "../components/ops/SharedOpsWorkspace";
import ModulePage from "../components/ModulePage";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * Club Operations: the shared cross-department workspace (tasks,
 * calendar, notifications, documents, approvals, audit) plus the
 * module records view for department-specific resources.
 */
export default function ClubOperationsPage(props) {
  const [tab, setTab] = useState("workspace");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Club Operations</Heading>
          <Text color="color.text.subtle">
            Shared tasks, calendar, notifications, documents, approvals and audit.
          </Text>
        </Stack>
      </Box>

      <Inline space="space.100">
        <Button
          appearance={tab === "workspace" ? "primary" : "subtle"}
          onClick={() => setTab("workspace")}
        >
          Workspace
        </Button>
        <Button
          appearance={tab === "records" ? "primary" : "subtle"}
          onClick={() => setTab("records")}
        >
          Department records
        </Button>
      </Inline>

      {tab === "workspace" ? (
        <SharedOpsWorkspace roles={props.roles} />
      ) : (
        <ModulePage pageId="club-operations" {...props} />
      )}
    </Stack>
  );
}
