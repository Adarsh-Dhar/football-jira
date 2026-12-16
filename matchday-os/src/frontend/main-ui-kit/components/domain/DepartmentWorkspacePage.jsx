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
  ...props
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
        {TABS.map((t) => (
          <Button
            key={t.id}
            appearance={tab === t.id ? "primary" : "subtle"}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
      </Inline>

      {tab === "workspace" ? (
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
