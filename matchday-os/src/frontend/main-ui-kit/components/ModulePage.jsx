import React, { useRef } from "react";
import {
  Box,
  Heading,
  SectionMessage,
  Stack,
  Text,
  xcss,
} from "@forge/react";

import { getPage } from "../workflows/workflow-catalog";
import ResourceSection from "./shared/ResourceSection";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * ModulePage renders one screen: a header, an optional
 * sensitive-data notice, then one ResourceSection per declared
 * resource with its own filters, table, detail panel, structured
 * form and approval actions. Department pages compose the same
 * ResourceSection building blocks with their own workflow extras.
 */
export default function ModulePage({ pageId, roles = [], clubEpochRef }) {
  const page = getPage(pageId);
  const fallbackEpoch = useRef(0);
  const epochRef = clubEpochRef || fallbackEpoch;

  if (!page) {
    return (
      <SectionMessage appearance="warning">Unknown page “{pageId}”.</SectionMessage>
    );
  }

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.100">
          <Heading as="h2">{page.title}</Heading>
          <Text color="color.text.subtle">{page.description}</Text>
          {page.sensitiveNote ? (
            <SectionMessage appearance="information">{page.sensitiveNote}</SectionMessage>
          ) : null}
        </Stack>
      </Box>
      {page.sections.map((section, index) => {
        const resourceKey = `${section.moduleId}/${section.resourceId}`;
        return (
          <ResourceSection
            key={`${section.moduleId}-${section.resourceId}-${index}`}
            section={section}
            resourceKey={resourceKey}
            roles={roles}
            epochRef={epochRef}
          />
        );
      })}
    </Stack>
  );
}
