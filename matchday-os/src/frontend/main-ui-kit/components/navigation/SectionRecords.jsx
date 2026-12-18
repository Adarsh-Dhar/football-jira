import React, { useMemo, useRef } from "react";
import { Box, Heading, SectionMessage, Stack, Text, xcss } from "@forge/react";

import ResourceSection from "../shared/ResourceSection";
import { resolvePicks } from "../../workflows/navigation-catalog";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * SectionRecords renders a focused set of existing resource sections
 * (list, detail, structured create form, approval actions) picked by
 * the navigation catalogue. It reuses ResourceSection untouched, so
 * every record and workflow keeps working exactly as before.
 */
export default function SectionRecords({ title, description, picks, roles = [], clubEpochRef }) {
  const fallbackEpoch = useRef(0);
  const epochRef = clubEpochRef || fallbackEpoch;
  const sections = useMemo(() => resolvePicks(picks), [picks]);

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">{title}</Heading>
          {description ? <Text color="color.text.subtle">{description}</Text> : null}
        </Stack>
      </Box>
      {!sections.length ? (
        <SectionMessage appearance="warning">No records are configured for this section.</SectionMessage>
      ) : null}
      {sections.map((section, index) => (
        <ResourceSection
          key={`${section.moduleId}-${section.resourceId}-${index}`}
          section={section}
          resourceKey={`${section.moduleId}/${section.resourceId}`}
          roles={roles}
          epochRef={epochRef}
        />
      ))}
    </Stack>
  );
}
