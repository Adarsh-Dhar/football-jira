// Page registry: maps each dedicated page id to its component. Extracted from the
// old PageRouter so navigation (AreaShell) no longer depends on a router component.

import AdministrationPage from "./AdministrationPage";
import ClubOperationsPage from "./ClubOperationsPage";
import ContractsPage from "./ContractsPage";
import EligibilityPage from "./EligibilityPage";
import FinancePage from "./FinancePage";
import GovernancePage from "./GovernancePage";
import IntelligencePage from "./IntelligencePage";
import ManagementPage from "./ManagementPage";
import MatchweekPage from "./MatchweekPage";
import MediaPage from "./MediaPage";
import MedicalPage from "./MedicalPage";
import PerformancePage from "./PerformancePage";
import PeopleAcademyPage from "./PeopleAcademyPage";
import PlayerRelationsPage from "./PlayerRelationsPage";
import RecruitmentPage from "./RecruitmentPage";
import SquadPage from "./SquadPage";
import TacticalPage from "./TacticalPage";
import TrainingPage from "./TrainingPage";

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
