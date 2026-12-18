import React from "react";
import { Box, Inline, Stack, Text, xcss } from "@forge/react";

import AdministrationPage from "../../pages/AdministrationPage";
import ClubOperationsPage from "../../pages/ClubOperationsPage";
import ContractsPage from "../../pages/ContractsPage";
import EligibilityPage from "../../pages/EligibilityPage";
import FinancePage from "../../pages/FinancePage";
import GovernancePage from "../../pages/GovernancePage";
import IntelligencePage from "../../pages/IntelligencePage";
import ManagementPage from "../../pages/ManagementPage";
import MatchweekPage from "../../pages/MatchweekPage";
import MediaPage from "../../pages/MediaPage";
import MedicalPage from "../../pages/MedicalPage";
import PerformancePage from "../../pages/PerformancePage";
import PeopleAcademyPage from "../../pages/PeopleAcademyPage";
import PlayerRelationsPage from "../../pages/PlayerRelationsPage";
import RecruitmentPage from "../../pages/RecruitmentPage";
import SquadPage from "../../pages/SquadPage";
import TacticalPage from "../../pages/TacticalPage";
import TrainingPage from "../../pages/TrainingPage";
import Sidebar from "./Sidebar";
import { canSeePage, rolesForPage } from "../../workflows/permissions";

export const PAGE_COMPONENTS = {
  management: ManagementPage,
  squad: SquadPage,
  matchweek: MatchweekPage,
  medical: MedicalPage,
  eligibility: EligibilityPage,
  training: TrainingPage,
  tactical: TacticalPage,
  performance: PerformancePage,
  "player-relations": PlayerRelationsPage,
  contracts: ContractsPage,
  recruitment: RecruitmentPage,
  "club-operations": ClubOperationsPage,
  "people-academy": PeopleAcademyPage,
  finance: FinancePage,
  governance: GovernancePage,
  media: MediaPage,
  intelligence: IntelligencePage,
  administration: AdministrationPage,
};

const softPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.200",
});

// UI Kit Box has no `style` prop - widths must go through xcss.
// width/flexGrow/minWidth accept raw CSS values; shouldWrap stays
// off so the content pane never drops below the sidebar.
const sidebarPaneStyles = xcss({
  width: "15rem",
});

const contentPaneStyles = xcss({
  flexGrow: 1,
  minWidth: "32rem",
});

/**
 * PageRouter owns which dedicated screen is visible. It receives the
 * shell's shared state (dashboard payload, active club roles, club
 * epoch ref) and passes it through to the selected page.
 */
export default function PageRouter({ activePageId, onSelectPage, roles = [], dashboard = {}, clubEpochRef }) {
  const pageAllowed = canSeePage(activePageId, roles);
  const PageComponent = PAGE_COMPONENTS[activePageId];

  return (
    <Inline space="space.200" alignBlock="start" grow="fill">
      <Box xcss={sidebarPaneStyles}>
        <Sidebar activePageId={activePageId} onSelect={onSelectPage} roles={roles} />
      </Box>
      <Box xcss={contentPaneStyles}>
        {pageAllowed && PageComponent ? (
          <PageComponent
            dashboard={dashboard}
            roles={roles}
            clubEpochRef={clubEpochRef}
          />
        ) : (
          <Box xcss={softPanelStyles}>
            <Stack space="space.100">
              <Text weight="semibold">Page unavailable</Text>
              <Text color="color.text.subtle" size="small">
                Your club role does not have access to this screen. Ask an
                administrator to grant the required role.
              </Text>
            </Stack>
          </Box>
        )}
      </Box>
    </Inline>
  );
}
