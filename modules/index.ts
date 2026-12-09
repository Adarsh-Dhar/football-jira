// MATCHDAY OS modules backend - main server entry point.
//
// This is the ONLY file responsible for starting the HTTP server.
// It imports every module's router and mounts it under /modules/<name>,
// e.g. POST /modules/academy-youth-development/players.
//
// Each module directory is self-contained: routes, middleware,
// controllers, services, repositories, schemas, policies, jobs,
// events, migrations, tests and docs all live inside it.
import express from "express";
import academyYouthDevelopment from "./features/academy-youth-development/index.ts";
import aiFootballOperationsIntelligence from "./features/ai-football-operations-intelligence/index.ts";
import aiManagerAutomation from "./features/ai-manager-automation/index.ts";
import changeImpactEngine from "./features/change-impact-engine/index.ts";
import clubCommandCentre from "./features/club-command-centre/index.ts";
import clubEthicsConductCompliance from "./features/club-ethics-conduct-compliance/index.ts";
import clubEventsHospitalityCommunityEngagement from "./features/club-events-hospitality-community-engagement/index.ts";
import clubKnowledgeStandardOperatingProcedures from "./features/club-knowledge-standard-operating-procedures/index.ts";
import clubStructureHierarchyGovernance from "./features/club-structure-hierarchy-governance/index.ts";
import coachingTrainingManagement from "./features/coaching-training-management/index.ts";
import communicationInternalCollaboration from "./features/communication-internal-collaboration/index.ts";
import contractsTransfersRegistration from "./features/contracts-transfers-registration/index.ts";
import crossDepartmentDependencyEngine from "./features/cross-department-dependency-engine/index.ts";
import departmentManagement from "./features/department-management/index.ts";
import facilitiesInfrastructureMaintenance from "./features/facilities-infrastructure-maintenance/index.ts";
import financeBudgetsClubExpenditure from "./features/finance-budgets-club-expenditure/index.ts";
import fixtureMatchweekManager from "./features/fixture-matchweek-manager/index.ts";
import injuryManagementRehabilitation from "./features/injury-management-rehabilitation/index.ts";
import kitEquipmentManagement from "./features/kit-equipment-management/index.ts";
import matchOfficialsCompetitionAdministration from "./features/match-officials-competition-administration/index.ts";
import matchdayOperationsIncidentCentre from "./features/matchday-operations-incident-centre/index.ts";
import mediaCommunicationsManagement from "./features/media-communications-management/index.ts";
import mediaMarketingClubCommunications from "./features/media-marketing-club-communications/index.ts";
import medicalPerformanceCoordination from "./features/medical-performance-coordination/index.ts";
import nutritionCateringManagement from "./features/nutrition-catering-management/index.ts";
import playerDisciplineFinesBehaviourManagement from "./features/player-discipline-fines-behaviour-management/index.ts";
import playerPerformanceSportsScience from "./features/player-performance-sports-science/index.ts";
import playerPrPersonalBrandingReputation from "./features/player-pr-personal-branding-reputation/index.ts";
import playerRelationsManagement from "./features/player-relations-management/index.ts";
import playerWelfarePersonalSupport from "./features/player-welfare-personal-support/index.ts";
import recruitmentScoutingTalentIdentification from "./features/recruitment-scouting-talent-identification/index.ts";
import seasonPlanningLongTermStrategy from "./features/season-planning-long-term-strategy/index.ts";
import securitySafetyRiskManagement from "./features/security-safety-risk-management/index.ts";
import squadPlayerCoordination from "./features/squad-player-coordination/index.ts";
import staffManagementHumanResources from "./features/staff-management-human-resources/index.ts";
import suspensionPlayerEligibilityManagement from "./features/suspension-player-eligibility-management/index.ts";
import tacticalStrategyDecisionManagement from "./features/tactical-strategy-decision-management/index.ts";
import teamCultureSocialActivitiesTeamBonding from "./features/team-culture-social-activities-team-bonding/index.ts";
import travelAccommodationRelocation from "./features/travel-accommodation-relocation/index.ts";
import travelLogisticsManagement from "./features/travel-logistics-management/index.ts";

const app = express();

// Parse JSON request bodies for all module routes.
app.use(express.json());

app.use("/modules/academy-youth-development", academyYouthDevelopment);
app.use("/modules/ai-football-operations-intelligence", aiFootballOperationsIntelligence);
app.use("/modules/ai-manager-automation", aiManagerAutomation);
app.use("/modules/change-impact-engine", changeImpactEngine);
app.use("/modules/club-command-centre", clubCommandCentre);
app.use("/modules/club-ethics-conduct-compliance", clubEthicsConductCompliance);
app.use("/modules/club-events-hospitality-community-engagement", clubEventsHospitalityCommunityEngagement);
app.use("/modules/club-knowledge-standard-operating-procedures", clubKnowledgeStandardOperatingProcedures);
app.use("/modules/club-structure-hierarchy-governance", clubStructureHierarchyGovernance);
app.use("/modules/coaching-training-management", coachingTrainingManagement);
app.use("/modules/communication-internal-collaboration", communicationInternalCollaboration);
app.use("/modules/contracts-transfers-registration", contractsTransfersRegistration);
app.use("/modules/cross-department-dependency-engine", crossDepartmentDependencyEngine);
app.use("/modules/department-management", departmentManagement);
app.use("/modules/facilities-infrastructure-maintenance", facilitiesInfrastructureMaintenance);
app.use("/modules/finance-budgets-club-expenditure", financeBudgetsClubExpenditure);
app.use("/modules/fixture-matchweek-manager", fixtureMatchweekManager);
app.use("/modules/injury-management-rehabilitation", injuryManagementRehabilitation);
app.use("/modules/kit-equipment-management", kitEquipmentManagement);
app.use("/modules/match-officials-competition-administration", matchOfficialsCompetitionAdministration);
app.use("/modules/matchday-operations-incident-centre", matchdayOperationsIncidentCentre);
app.use("/modules/media-communications-management", mediaCommunicationsManagement);
app.use("/modules/media-marketing-club-communications", mediaMarketingClubCommunications);
app.use("/modules/medical-performance-coordination", medicalPerformanceCoordination);
app.use("/modules/nutrition-catering-management", nutritionCateringManagement);
app.use("/modules/player-discipline-fines-behaviour-management", playerDisciplineFinesBehaviourManagement);
app.use("/modules/player-performance-sports-science", playerPerformanceSportsScience);
app.use("/modules/player-pr-personal-branding-reputation", playerPrPersonalBrandingReputation);
app.use("/modules/player-relations-management", playerRelationsManagement);
app.use("/modules/player-welfare-personal-support", playerWelfarePersonalSupport);
app.use("/modules/recruitment-scouting-talent-identification", recruitmentScoutingTalentIdentification);
app.use("/modules/season-planning-long-term-strategy", seasonPlanningLongTermStrategy);
app.use("/modules/security-safety-risk-management", securitySafetyRiskManagement);
app.use("/modules/squad-player-coordination", squadPlayerCoordination);
app.use("/modules/staff-management-human-resources", staffManagementHumanResources);
app.use("/modules/suspension-player-eligibility-management", suspensionPlayerEligibilityManagement);
app.use("/modules/tactical-strategy-decision-management", tacticalStrategyDecisionManagement);
app.use("/modules/team-culture-social-activities-team-bonding", teamCultureSocialActivitiesTeamBonding);
app.use("/modules/travel-accommodation-relocation", travelAccommodationRelocation);
app.use("/modules/travel-logistics-management", travelLogisticsManagement);

// Central error handler - module errors should be normalised before this point.
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`Modules backend running on http://localhost:${PORT}`);
});

export default app;
