import React, { useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  Stack,
  Text,
  xcss,
} from "@forge/react";

import ModulePage from "../ModulePage";
import ResourcePanel from "./ResourcePanel";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * DomainPage is the standard dedicated-screen shell: a workspace tab
 * of curated live panels over the module's real endpoints, plus an
 * "All records" tab that keeps the generic ModulePage catalogue
 * view for full CRUD coverage.
 */
export default function DomainPage({
  title,
  description,
  pageId,
  panels = [],
  extra,
  roles = [],
  clubEpochRef,
}) {
  const [tab, setTab] = useState("workspace");

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">{title}</Heading>
          <Text color="color.text.subtle">{description}</Text>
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
          All records
        </Button>
      </Inline>

      {tab === "workspace" ? (
        <Stack space="space.200">
          {extra}
          <Inline shouldWrap space="space.200" alignBlock="start">
            {panels.map((panel, index) => (
              <Box key={panel.path || index} style={{ flex: 1, minWidth: 280 }}>
                <ResourcePanel {...panel} />
              </Box>
            ))}
          </Inline>
        </Stack>
      ) : (
        <ModulePage pageId={pageId} roles={roles} clubEpochRef={clubEpochRef} />
      )}
    </Stack>
  );
}
