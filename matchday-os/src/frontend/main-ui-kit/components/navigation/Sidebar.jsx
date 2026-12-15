import React from "react";
import { Box, Button, Heading, Inline, Stack, Text, xcss } from "@forge/react";

import { PAGES } from "../../workflows/workflow-catalog";
import { canSeePage } from "../../workflows/permissions";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * Sidebar lists the dedicated screens the active club's roles may
 * see. Pages hidden by PAGE_PERMISSIONS are not rendered at all.
 */
export default function Sidebar({ activePageId, onSelect, roles = [] }) {
  const pages = PAGES.filter((page) => canSeePage(page.id, roles));

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.100">
        <Heading as="h3">Club pages</Heading>
        {pages.map((page) => (
          <Button
            key={page.id}
            appearance={page.id === activePageId ? "primary" : "subtle"}
            onClick={() => onSelect(page.id)}
          >
            {page.title}
          </Button>
        ))}
        {!pages.length ? (
          <Text color="color.text.subtle" size="small">
            No dedicated pages are available for your role.
          </Text>
        ) : null}
      </Stack>
    </Box>
  );
}
