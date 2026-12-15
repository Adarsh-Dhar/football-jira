import React, { useRef } from "react";
import {
  Box,
  Heading,
  SectionMessage,
  Stack,
  Text,
  xcss,
} from "@forge/react";

import { getPage } from "../../workflows/workflow-catalog";
import ResourceSection from "../shared/ResourceSection";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * DepartmentPage is the primary working interface for a club
 * department. Unlike DomainPage (read-only summary panels plus a
 * generic records fallback), it renders every curated resource
 * section for the department as a full ResourceSection: paginated
 * tables, filters, structured create/edit forms, record detail and
 * approval actions - the same workflows ModulePage exposes, but as
 * the department's main screen rather than a secondary tab.
 *
 * `extra` lets a page inject department-specific workflow widgets
 * (queues, sign-offs, cross-module links) above the resource list.
 */
export default function DepartmentPage({
  pageId,
  title,
  description,
  extra,
  roles = [],
  clubEpochRef,
}) {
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
          <Heading as="h2">{title ?? page.title}</Heading>
          <Text color="color.text.subtle">{description ?? page.description}</Text>
          {page.sensitiveNote ? (
            <SectionMessage appearance="information">{page.sensitiveNote}</SectionMessage>
          ) : null}
        </Stack>
      </Box>
      {extra}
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
