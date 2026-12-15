import React from "react";
import { Box, Heading, Inline, Stack, Text, xcss } from "@forge/react";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * DepartmentActivity summarises departmental objectives and
 * cross-department dependencies from the dashboard payload.
 */
export default function DepartmentActivity({ dashboard = {} }) {
  const departments = dashboard.departments?.available ? dashboard.departments.items || [] : [];

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">Department activity</Heading>
        {!dashboard.departments?.available ? (
          <Text color="color.text.subtle" size="small">Department data is not accessible for this account.</Text>
        ) : departments.length === 0 ? (
          <Text color="color.text.subtle" size="small">No departments configured.</Text>
        ) : (
          departments.slice(0, 8).map((department, index) => (
            <Inline key={department.id || index} spread="space-between" alignBlock="center">
              <Stack space="space.025">
                <Text weight="semibold" size="small">
                  {department.name || department.departmentName || "Department"}
                </Text>
                {department.headName ? (
                  <Text size="small" color="color.text.subtle">Head: {department.headName}</Text>
                ) : null}
              </Stack>
              {department.status ? (
                <Text size="small" color="color.text.subtle">{String(department.status)}</Text>
              ) : null}
            </Inline>
          ))
        )}
      </Stack>
    </Box>
  );
}
