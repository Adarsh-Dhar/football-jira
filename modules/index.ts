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
import "./dev-auth.ts";
import academyYouthDevelopment, {
  configureAcademyAccess,
} from "./features/academy-youth-development/index.ts";
import {
  academyJobHandlers,
  createAcademyJobSystem,
} from "./features/academy-youth-development/jobs/index.ts";
import { assertRequiredAcademyProviders } from "./features/academy-youth-development/integrations/health.ts";
import {
  checkDatabaseReadiness,
  closeDatabase,
  configureDatabase,
} from "./features/academy-youth-development/database/index.ts";
import {
  createPgDatabase,
  pgConfigFromEnv,
} from "./shared/database/index.ts";
import aiFootballOperationsIntelligence, {
  configureAiopsAccess,
  createAiopsJobSystem,
  aiopsJobHandlers,
} from "./features/ai-football-operations-intelligence/index.ts";
import aiManagerAutomation, {
  configureAutomAccess,
  createAutomJobSystem,
  automJobHandlers,
} from "./features/ai-manager-automation/index.ts";
import changeImpactEngine, {
  configureChangeImpactAccess,
  createChangeImpactEngineJobSystem,
  impactJobHandlers,
} from "./features/change-impact-engine/index.ts";
import clubCommandCentre, {
  configureClubCommandCentreAccess,
  createClubCommandCentreJobSystem,
  commandCentreJobHandlers,
} from "./features/club-command-centre/index.ts";
import clubEthicsConductCompliance, {
  configureEthicsAccess,
  createEthicsJobSystem,
  ethicsJobHandlers,
} from "./features/club-ethics-conduct-compliance/index.ts";
import clubEventsHospitalityCommunityEngagement, {
  configureCeventAccess,
  createCeventJobSystem,
  ceventJobHandlers,
} from "./features/club-events-hospitality-community-engagement/index.ts";
import clubKnowledgeStandardOperatingProcedures, {
  configureSopAccess,
  createSopJobSystem,
  sopJobHandlers,
} from "./features/club-knowledge-standard-operating-procedures/index.ts";
import clubStructureHierarchyGovernance, {
  configureGovAccess,
  createGovJobSystem,
  govJobHandlers,
} from "./features/club-structure-hierarchy-governance/index.ts";
import coachingTrainingManagement, {
  configureCoachingTrainingAccess,
  createCoachingTrainingJobSystem,
  coachingTrainingJobHandlers,
} from "./features/coaching-training-management/index.ts";
import communicationInternalCollaboration, {
  configureCommsAccess,
  createCommsJobSystem,
  commsJobHandlers,
} from "./features/communication-internal-collaboration/index.ts";
import contractsTransfersRegistration, {
  configureCtrAccess,
  createCtrJobSystem,
  ctrJobHandlers,
} from "./features/contracts-transfers-registration/index.ts";
import crossDepartmentDependencyEngine, {
  configureDependencyEngineAccess,
  createDependencyEngineJobSystem,
  dependencyEngineJobHandlers,
} from "./features/cross-department-dependency-engine/index.ts";
import departmentManagement, {
  configureDepartmentManagementAccess,
  createDepartmentManagementJobSystem,
  departmentManagementJobHandlers,
} from "./features/department-management/index.ts";
import facilitiesInfrastructureMaintenance, {
  configureFacAccess,
  createFacJobSystem,
  facJobHandlers,
} from "./features/facilities-infrastructure-maintenance/index.ts";
import financeBudgetsClubExpenditure, {
  configureFinAccess,
  createFinJobSystem,
  finJobHandlers,
} from "./features/finance-budgets-club-expenditure/index.ts";
import fixtureMatchweekManager, {
  configureFixtureMatchweekAccess,
  createFixtureMatchweekJobSystem,
  fixtureMatchweekJobHandlers,
} from "./features/fixture-matchweek-manager/index.ts";
import injuryManagementRehabilitation, {
  configureInjuryManagementAccess,
  createInjuryManagementJobSystem,
  injuryManagementJobHandlers,
} from "./features/injury-management-rehabilitation/index.ts";
import kitEquipmentManagement, {
  configureKitAccess,
  createKitJobSystem,
  kitJobHandlers,
} from "./features/kit-equipment-management/index.ts";
import matchOfficialsCompetitionAdministration, {
  configureCompAccess,
  createCompJobSystem,
  compJobHandlers,
} from "./features/match-officials-competition-administration/index.ts";
import matchdayOperationsIncidentCentre, {
  configureMdayAccess,
  createMdayJobSystem,
  mdayJobHandlers,
} from "./features/matchday-operations-incident-centre/index.ts";
import mediaCommunicationsManagement, {
  configureMediaAccess,
  createMediaJobSystem,
  mediaJobHandlers,
} from "./features/media-communications-management/index.ts";
import mediaMarketingClubCommunications, {
  configureMktgAccess,
  createMktgJobSystem,
  mktgJobHandlers,
} from "./features/media-marketing-club-communications/index.ts";
import medicalPerformanceCoordination, {
  configureMedicalPerformanceCoordinationAccess,
  createMedicalPerformanceJobSystem,
  medicalPerformanceJobHandlers,
} from "./features/medical-performance-coordination/index.ts";
import nutritionCateringManagement, {
  configureNutrAccess,
  createNutrJobSystem,
  nutrJobHandlers,
} from "./features/nutrition-catering-management/index.ts";
import playerDisciplineFinesBehaviourManagement, {
  configureDiscAccess,
  createDiscJobSystem,
  discJobHandlers,
} from "./features/player-discipline-fines-behaviour-management/index.ts";
import playerPerformanceSportsScience, {
  configurePerfSportsScienceAccess,
  createPerfSportsScienceJobSystem,
  perfSportsScienceJobHandlers,
} from "./features/player-performance-sports-science/index.ts";
import playerPrPersonalBrandingReputation, {
  configurePprAccess,
  createPprJobSystem,
  pprJobHandlers,
} from "./features/player-pr-personal-branding-reputation/index.ts";
import playerRelationsManagement, {
  configureRelAccess,
  createRelJobSystem,
  relJobHandlers,
} from "./features/player-relations-management/index.ts";
import playerWelfarePersonalSupport, {
  configureWelfAccess,
  createWelfJobSystem,
  welfJobHandlers,
} from "./features/player-welfare-personal-support/index.ts";
import recruitmentScoutingTalentIdentification, {
  configureRecruitAccess,
  createRecruitJobSystem,
  recruitJobHandlers,
} from "./features/recruitment-scouting-talent-identification/index.ts";
import seasonPlanningLongTermStrategy, {
  configureSeasonAccess,
  createSeasonJobSystem,
  seasonJobHandlers,
} from "./features/season-planning-long-term-strategy/index.ts";
import securitySafetyRiskManagement, {
  configureSecAccess,
  createSecJobSystem,
  secJobHandlers,
} from "./features/security-safety-risk-management/index.ts";
import squadPlayerCoordination, {
  configureSquadPlayerCoordinationAccess,
  createSquadJobSystem,
  squadJobHandlers,
} from "./features/squad-player-coordination/index.ts";
import staffManagementHumanResources, {
  configureHrAccess,
  createHrJobSystem,
  hrJobHandlers,
} from "./features/staff-management-human-resources/index.ts";
import suspensionPlayerEligibilityManagement, {
  configureEligAccess,
  createEligJobSystem,
  eligJobHandlers,
} from "./features/suspension-player-eligibility-management/index.ts";
import tacticalStrategyDecisionManagement, {
  configureTactAccess,
  createTactJobSystem,
  tactJobHandlers,
} from "./features/tactical-strategy-decision-management/index.ts";
import teamCultureSocialActivitiesTeamBonding, {
  configureCultureAccess,
  createCultureJobSystem,
  cultureJobHandlers,
} from "./features/team-culture-social-activities-team-bonding/index.ts";
import travelAccommodationRelocation, {
  configureAccomAccess,
  createAccomJobSystem,
  accomJobHandlers,
} from "./features/travel-accommodation-relocation/index.ts";
import travelLogisticsManagement, {
  configureLogiAccess,
  createLogiJobSystem,
  logiJobHandlers,
} from "./features/travel-logistics-management/index.ts";

const app = express();

// Single Postgres for every module. The pg pool is registered through
// the existing configureDatabase() hook so the Academy repositories
// work unchanged; other modules will reuse the same pool.
const database = process.env.DATABASE_URL
  ? createPgDatabase(pgConfigFromEnv())
  : null;

if (database) {
  configureDatabase(database.factory);
  configureAcademyAccess();
  configureAiopsAccess();
  configureAutomAccess();
  configureChangeImpactAccess();
  configureClubCommandCentreAccess();
  configureEthicsAccess();
  configureCeventAccess();
  configureSopAccess();
  configureGovAccess();
  configureCoachingTrainingAccess();
  configureCommsAccess();
  configureCtrAccess();
  configureDependencyEngineAccess();
  configureDepartmentManagementAccess();
  configureFacAccess();
  configureFinAccess();
  configureFixtureMatchweekAccess();
  configureInjuryManagementAccess();
  configureKitAccess();
  configureCompAccess();
  configureMdayAccess();
  configureMediaAccess();
  configureMktgAccess();
  configureMedicalPerformanceCoordinationAccess();
  configureNutrAccess();
  configureDiscAccess();
  configurePerfSportsScienceAccess();
  configurePprAccess();
  configureRelAccess();
  configureWelfAccess();
  configureRecruitAccess();
  configureSeasonAccess();
  configureSecAccess();
  configureSquadPlayerCoordinationAccess();
  configureHrAccess();
  configureEligAccess();
  configureTactAccess();
  configureCultureAccess();
  configureAccomAccess();
  configureLogiAccess();
} else if (process.env.NODE_ENV === "production") {
  throw new Error("DATABASE_URL is required in production");
} else {
  console.warn("DATABASE_URL not set - database-backed routes will fail.");
}

// Parse JSON request bodies for all module routes. Keep the raw
// bytes so webhook signature checks (e.g. DocuSign Connect HMAC)
// verify the exact payload DocuSign sent.
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  }),
);

// Readiness probe: 200 only when the database answers.
app.get("/health", async (_req, res) => {
  if (!database) {
    res.status(200).json({ status: "ok", database: "not_configured" });
    return;
  }
  const ok = await checkDatabaseReadiness();
  res
    .status(ok ? 200 : 503)
    .json({ status: ok ? "ok" : "unavailable", database: ok ? "up" : "down" });
});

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

// Fail loudly at startup when ACADEMY_REQUIRED_PROVIDERS names
// an integration that is unconfigured or unhealthy.
await assertRequiredAcademyProviders();

const server = app.listen(PORT, () => {
  console.log(`Modules backend running on http://localhost:${PORT}`);
});

// Scheduled jobs (reminders, expiry checks, reconciliations) and the
// event_outbox relay (`integrations.outbox-dispatch`, every minute)
// only run when a database is configured. Set
// ACADEMY_JOBS_ENABLED=false to disable in tests or one-off scripts.
const academyJobs =
  database && process.env.ACADEMY_JOBS_ENABLED !== "false"
    ? createAcademyJobSystem(academyJobHandlers, {
        logger: console,
      })
    : null;
academyJobs?.start();
if (academyJobs) {
  console.log("Academy job system started (incl. outbox relay)");
}

// Every other module's scheduled jobs (stale-record reviews,
// outbox dispatch, audit-log reviews, ...) run the same way.
// Each module's integrations.outbox-dispatch job drains its own
// <prefix>_event_outbox every minute. Set MODULES_JOBS_ENABLED=false
// to disable in tests or one-off scripts.
const moduleJobSystems =
  database && process.env.MODULES_JOBS_ENABLED !== "false"
    ? [
        createAiopsJobSystem(aiopsJobHandlers, { logger: console }),
        createAutomJobSystem(automJobHandlers, { logger: console }),
        createChangeImpactEngineJobSystem(impactJobHandlers, { logger: console }),
        createClubCommandCentreJobSystem(commandCentreJobHandlers, { logger: console }),
        createEthicsJobSystem(ethicsJobHandlers, { logger: console }),
        createCeventJobSystem(ceventJobHandlers, { logger: console }),
        createSopJobSystem(sopJobHandlers, { logger: console }),
        createGovJobSystem(govJobHandlers, { logger: console }),
        createCoachingTrainingJobSystem(coachingTrainingJobHandlers, { logger: console }),
        createCommsJobSystem(commsJobHandlers, { logger: console }),
        createCtrJobSystem(ctrJobHandlers, { logger: console }),
        createDependencyEngineJobSystem(dependencyEngineJobHandlers, { logger: console }),
        createDepartmentManagementJobSystem(departmentManagementJobHandlers, { logger: console }),
        createFacJobSystem(facJobHandlers, { logger: console }),
        createFinJobSystem(finJobHandlers, { logger: console }),
        createFixtureMatchweekJobSystem(fixtureMatchweekJobHandlers, { logger: console }),
        createInjuryManagementJobSystem(injuryManagementJobHandlers, { logger: console }),
        createKitJobSystem(kitJobHandlers, { logger: console }),
        createCompJobSystem(compJobHandlers, { logger: console }),
        createMdayJobSystem(mdayJobHandlers, { logger: console }),
        createMediaJobSystem(mediaJobHandlers, { logger: console }),
        createMktgJobSystem(mktgJobHandlers, { logger: console }),
        createMedicalPerformanceJobSystem(medicalPerformanceJobHandlers, { logger: console }),
        createNutrJobSystem(nutrJobHandlers, { logger: console }),
        createDiscJobSystem(discJobHandlers, { logger: console }),
        createPerfSportsScienceJobSystem(perfSportsScienceJobHandlers, { logger: console }),
        createPprJobSystem(pprJobHandlers, { logger: console }),
        createRelJobSystem(relJobHandlers, { logger: console }),
        createWelfJobSystem(welfJobHandlers, { logger: console }),
        createRecruitJobSystem(recruitJobHandlers, { logger: console }),
        createSeasonJobSystem(seasonJobHandlers, { logger: console }),
        createSecJobSystem(secJobHandlers, { logger: console }),
        createSquadJobSystem(squadJobHandlers, { logger: console }),
        createHrJobSystem(hrJobHandlers, { logger: console }),
        createEligJobSystem(eligJobHandlers, { logger: console }),
        createTactJobSystem(tactJobHandlers, { logger: console }),
        createCultureJobSystem(cultureJobHandlers, { logger: console }),
        createAccomJobSystem(accomJobHandlers, { logger: console }),
        createLogiJobSystem(logiJobHandlers, { logger: console }),
      ]
    : [];
for (const jobs of moduleJobSystems) {
  jobs.start();
}
if (moduleJobSystems.length > 0) {
  console.log(
    `Module job systems started (${moduleJobSystems.length} modules)`,
  );
}

// Low-latency outbox drain: the integrations.outbox-dispatch job
// runs every minute; this loop picks events up within seconds.
// claimPending uses FOR UPDATE SKIP LOCKED, so running alongside
// the job is safe. The runtime is built once and ticks are
// non-overlapping (relayRunning guard).
let relayRuntime: {
  relay: { runOnce(n: number): Promise<unknown> };
  drainForeign(): Promise<unknown>;
} | null = null;
let relayRunning = false;

const outboxRelayTimer =
  database && process.env.ACADEMY_JOBS_ENABLED !== "false"
    ? setInterval(async () => {
        if (relayRunning) return;
        relayRunning = true;
        try {
          if (!relayRuntime) {
            const { createAcademyEventRuntime } = await import(
              "./features/academy-youth-development/events/outbox-runtime.ts"
            );
            const { getDatabaseClient } = await import(
              "./features/academy-youth-development/database/index.ts"
            );
            relayRuntime = createAcademyEventRuntime(
              await getDatabaseClient(),
            );
          }
          await relayRuntime.relay.runOnce(50);
          await relayRuntime.drainForeign();
        } catch (error) {
          console.error("Outbox relay tick failed:", error);
          relayRuntime = null; // rebuild on next tick
        } finally {
          relayRunning = false;
        }
      }, 15_000)
    : null;
outboxRelayTimer?.unref();

// Drain in-flight requests, then close the pool, before exiting.
async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    academyJobs?.stop();
    for (const jobs of moduleJobSystems) jobs.stop();
    if (outboxRelayTimer) clearInterval(outboxRelayTimer);
    await closeDatabase();
    await database?.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

export default app;
