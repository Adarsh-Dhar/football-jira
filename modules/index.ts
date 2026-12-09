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
import academyYouthDevelopment from "./features/academy-youth-development/index.js";
import aiFootballOperationsIntelligence from "./features/ai-football-operations-intelligence/index.js";
import aiManagerAutomation from "./features/ai-manager-automation/index.js";
import changeImpactEngine from "./features/change-impact-engine/index.js";
import clubCommandCentre from "./features/club-command-centre/index.js";
import clubEthicsConductCompliance from "./features/club-ethics-conduct-compliance/index.js";
import clubEventsHospitalityCommunityEngagement from "./features/club-events-hospitality-community-engagement/index.js";
import clubKnowledgeStandardOperatingProcedures from "./features/club-knowledge-standard-operating-procedures/index.js";
import clubStructureHierarchyGovernance from "./features/club-structure-hierarchy-governance/index.js";
import coachingTrainingManagement from "./features/coaching-training-management/index.js";
import communicationInternalCollaboration from "./features/communication-internal-collaboration/index.js";
import contractsTransfersRegistration from "./features/contracts-transfers-registration/index.js";
import crossDepartmentDependencyEngine from "./features/cross-department-dependency-engine/index.js";
import departmentManagement from "./features/department-management/index.js";
import facilitiesInfrastructureMaintenance from "./features/facilities-infrastructure-maintenance/index.js";
import financeBudgetsClubExpenditure from "./features/finance-budgets-club-expenditure/index.js";
import fixtureMatchweekManager from "./features/fixture-matchweek-manager/index.js";
import injuryManagementRehabilitation from "./features/injury-management-rehabilitation/index.js";
import kitEquipmentManagement from "./features/kit-equipment-management/index.js";
import matchOfficialsCompetitionAdministration from "./features/match-officials-competition-administration/index.js";
import matchdayOperationsIncidentCentre from "./features/matchday-operations-incident-centre/index.js";
import mediaCommunicationsManagement from "./features/media-communications-management/index.js";
import mediaMarketingClubCommunications from "./features/media-marketing-club-communications/index.js";
import medicalPerformanceCoordination from "./features/medical-performance-coordination/index.js";
import nutritionCateringManagement from "./features/nutrition-catering-management/index.js";
import playerDisciplineFinesBehaviourManagement from "./features/player-discipline-fines-behaviour-management/index.js";
import playerPerformanceSportsScience from "./features/player-performance-sports-science/index.js";
import playerPrPersonalBrandingReputation from "./features/player-pr-personal-branding-reputation/index.js";
import playerRelationsManagement from "./features/player-relations-management/index.js";
import playerWelfarePersonalSupport from "./features/player-welfare-personal-support/index.js";
import recruitmentScoutingTalentIdentification from "./features/recruitment-scouting-talent-identification/index.js";
import seasonPlanningLongTermStrategy from "./features/season-planning-long-term-strategy/index.js";
import securitySafetyRiskManagement from "./features/security-safety-risk-management/index.js";
import squadPlayerCoordination from "./features/squad-player-coordination/index.js";
import staffManagementHumanResources from "./features/staff-management-human-resources/index.js";
import suspensionPlayerEligibilityManagement from "./features/suspension-player-eligibility-management/index.js";
import tacticalStrategyDecisionManagement from "./features/tactical-strategy-decision-management/index.js";
import teamCultureSocialActivitiesTeamBonding from "./features/team-culture-social-activities-team-bonding/index.js";
import travelAccommodationRelocation from "./features/travel-accommodation-relocation/index.js";
import travelLogisticsManagement from "./features/travel-logistics-management/index.js";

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
