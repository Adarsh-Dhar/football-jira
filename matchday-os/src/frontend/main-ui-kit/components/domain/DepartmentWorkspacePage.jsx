import React, { useState } from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";

import { canSeeRecordsTab } from "../../workflows/permissions";
import DepartmentPage from "./DepartmentPage";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const TABS = [
  { id: "workspace", label: "Workspace" },
  { id: "records", label: "All records" },
];

/**
 * DepartmentWorkspacePage is the standard P1 department shell: a
 * dedicated operational workspace as the primary screen, with the
 * full generic records interface (tables, forms, approvals)
 * kept as a secondary tab.
 */
export default function DepartmentWorkspacePage({
  pageId,
  title,
  description,
  workspace: Workspace,
  roles = [],
  ...props
}) {
  // The generic "All records" browser is administrator-only, matching
  // the dedicated pages and NAVIGATION.md. The workspace tab is the
  // manager-facing surface and stays visible to every allowed role.
  const tabs = TABS.filter((t) => t.id !== "records" || canSeeRecordsTab(roles));
  const [tab, setTab] = useState("workspace");
  // If the records tab is hidden and somehow selected, fall back.
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "workspace";

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">{title}</Heading>
          <Text color="color.text.subtle">{description}</Text>
        </Stack>
      </Box>

      {tabs.length > 1 ? (
        <Inline space="space.100">
          {tabs.map((t) => (
            <Button
              key={t.id}
              appearance={activeTab === t.id ? "primary" : "subtle"}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </Inline>
      ) : null}

      {activeTab === "workspace" ? (
        <Workspace />
      ) : (
        <DepartmentPage
          pageId={pageId}
          title={title}
          description={description}
          {...props}
        />
      )}
    </Stack>
  );
}
