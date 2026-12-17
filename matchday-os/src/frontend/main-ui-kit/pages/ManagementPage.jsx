import React from "react";
import { Box, Heading, Inline, Stack, Text, xcss } from "@forge/react";

import DashboardOverview from "../components/dashboard/DashboardOverview";
import SquadSummary from "../components/dashboard/SquadSummary";
import InjuryAlerts from "../components/dashboard/InjuryAlerts";
import UpcomingFixtures from "../components/dashboard/UpcomingFixtures";
import PendingApprovals from "../components/dashboard/PendingApprovals";
import DepartmentActivity from "../components/dashboard/DepartmentActivity";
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
 * ManagementPage is the executive screen: it reuses the command-centre
 * dashboard payload (already fetched by the shell) for the overview
 * widgets, then renders the management module sections below.
 */
export default function ManagementPage({ dashboard = {}, roles = [], clubEpochRef }) {
  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Management</Heading>
          <Text color="color.text.subtle">
            Club-wide KPIs, notifications, departmental activity and pending decisions.
          </Text>
        </Stack>
      </Box>

      <DashboardOverview dashboard={dashboard} />

      <Inline shouldWrap space="space.200" alignBlock="start">
        <Box xcss={{ flexGrow: 1, minWidth: "280px" }}>
          <SquadSummary dashboard={dashboard} />
        </Box>
        <Box xcss={{ flexGrow: 1, minWidth: "280px" }}>
          <InjuryAlerts dashboard={dashboard} />
        </Box>
      </Inline>

      <Inline shouldWrap space="space.200" alignBlock="start">
        <Box xcss={{ flexGrow: 1, minWidth: "280px" }}>
          <UpcomingFixtures dashboard={dashboard} />
        </Box>
        <Box xcss={{ flexGrow: 1, minWidth: "280px" }}>
          <PendingApprovals dashboard={dashboard} />
        </Box>
      </Inline>

      <DepartmentActivity dashboard={dashboard} />

      <ModulePage pageId="management" roles={roles} clubEpochRef={clubEpochRef} />
    </Stack>
  );
}
