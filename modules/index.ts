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
import {
  devJobLogger,
  registerDevJobs,
  type DevJobSystem,
} from "./dev-jobs.ts";
import {
  ClubJobScheduler,
  createClubIdResolver,
  scheduledClubIds,
} from "./club-job-scheduler.ts";
import { runWithClubContext } from "./shared/database/context.ts";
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
  getDatabaseClient,
} from "./features/academy-youth-development/database/index.ts";
import {
  createPgDatabase,
  pgConfigFromEnv,
} from "./shared/database/index.ts";
import forgeIdentityRoutes from "./forge/club-identity-routes.ts";
import forgeJiraEventRoutes from "./forge/jira-events-routes.ts";
import forgeRovoRoutes from "./forge/rovo-routes.ts";
import {
  createMcpRouter,
  mcpAuth,
  mcpPost,
} from "./mcp/server.ts";
import { createDemoRouter } from "./db/demo/router.ts";
import { createSharedOperationsRouter } from "./shared/operations/router.ts";
import {
  authenticate as sharedAuthenticate,
  requireClubContext as sharedRequireClubContext,
  requirePermission as sharedRequirePermission,
} from "./features/squad-player-coordination/middleware/index.ts";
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
    // Shared document uploads travel as base64 inside JSON bodies;
    // 12mb covers the service's 8 MiB decoded cap (base64 inflates
    // ~33% to ~10.7 MiB) plus envelope overhead.
    limit: "12mb",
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

// Bare-domain fallbacks so MCP clients that drop the /mcp path or
// query string still connect: GET / returns service info as JSON
// (never a text 404) and POST / speaks the same MCP JSON-RPC
// protocol, gated by the same MCP_ACCESS_TOKEN check.
app.get("/", (_req, res) => {
  res.json({
    service: "matchday-os",
    mcp: "/mcp",
    health: "/health",
  });
});
app.post("/", mcpAuth, mcpPost);

// Forge identity endpoints: bootstrap, self-service club linking
// and admin club rename. All require a verified Forge Invocation
// Token; club provisioning identity always comes from the token.
app.use("/forge", forgeJiraEventRoutes);
app.use("/forge", forgeRovoRoutes);
app.use("/forge", forgeIdentityRoutes);

// Shared club operations (tasks, calendar, notifications,
// documents, audit) - one implementation for every department.
// Reuses the squad module's configured auth middleware; the
// verifier/permission checkers were wired by dev-auth above.
if (database) {
  app.use(
    "/shared",
    createSharedOperationsRouter({
      // authenticate/requireClubContext are factories - they must be
      // invoked once here, not passed bare (a bare factory never calls
      // next() and every request hangs).
      authenticate: sharedAuthenticate(),
      requireClubContext: sharedRequireClubContext(),
      requirePermission: sharedRequirePermission,
      dbFactory: () => database.factory(),
      // Shared documents reuse the academy object-storage driver:
      // S3 when AWS_* is configured, local disk in development.
      documentStorage: {
        createDownloadUrl: async ({ key, expiresInSeconds }) => {
          const { createAcademyIntegrations } = await import(
            "./features/academy-youth-development/integrations/factory.ts"
          );
          const s3 = createAcademyIntegrations().storage;
          if (s3) {
            return s3.createDownloadUrl({ key, expiresInSeconds });
          }
          const { LocalDiskStorageClient } = await import(
            "./features/academy-youth-development/integrations/documents/storage/local-storage.client.ts"
          );
          return new LocalDiskStorageClient().createDownloadUrl({
            key,
            expiresInSeconds,
          });
        },
        putObject: async ({ key, body, contentType }) => {
          const { createAcademyIntegrations } = await import(
            "./features/academy-youth-development/integrations/factory.ts"
          );
          const s3 = createAcademyIntegrations().storage;
          if (s3?.putObject) {
            await s3.putObject({ key, body, contentType });
            return;
          }
          const { LocalDiskStorageClient } = await import(
            "./features/academy-youth-development/integrations/documents/storage/local-storage.client.ts"
          );
          await new LocalDiskStorageClient().putObject({
            key,
            body,
            contentType,
          });
        },
      },
    }),
  );
}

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

// Demo Club Setup: development-only endpoints backing the
// "Populate Demo Club" admin action. Never mounted in production;
// set DEMO_SEED_ENABLED=false to disable explicitly. Admin-only via
// the "*" permission requirement inside the router.
if (
  process.env.NODE_ENV !== "production" &&
  process.env.DEMO_SEED_ENABLED !== "false"
) {
  app.use(
    "/demo",
    createDemoRouter({
      authenticate: sharedAuthenticate(),
      requireClubContext: sharedRequireClubContext(),
      requirePermission: sharedRequirePermission,
    }),
  );
}

// MCP endpoint (streamable HTTP) exposing read-only club data as
// tools for MCP clients such as the Claude connector. Mounted in
// every environment but the router itself refuses requests in
// production and requires MCP_ACCESS_TOKEN when configured.
app.use("/mcp", createMcpRouter());

// Central error handler - module errors should be normalised before this point.
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // body-parser rejects malformed JSON before module routers run, so
  // their entity.parse.failed mapping never sees these errors.
  if (
    err instanceof Error &&
    "type" in err &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    res.status(400).json({ error: "Malformed request body", code: "bad_request" });
    return;
  }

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
        logger: devJobLogger,
      })
    : null;
// Per-module schedulers are not started directly: they run jobs
// without a tenant context and see zero rows under RLS. The central
// ClubJobScheduler below runs every job once per configured club.

// Every other module's scheduled jobs (stale-record reviews,
// outbox dispatch, audit-log reviews, ...) run the same way.
// Each module's integrations.outbox-dispatch job drains its own
// <prefix>_event_outbox every minute. Set MODULES_JOBS_ENABLED=false
// to disable in tests or one-off scripts.
const moduleJobSystems: Array<[string, DevJobSystem]> =
  database && process.env.MODULES_JOBS_ENABLED !== "false"
    ? [
        ["ai-football-operations-intelligence", createAiopsJobSystem(aiopsJobHandlers, { logger: devJobLogger })],
        ["ai-manager-automation", createAutomJobSystem(automJobHandlers, { logger: devJobLogger })],
        ["change-impact-engine", createChangeImpactEngineJobSystem(impactJobHandlers, { logger: devJobLogger })],
        ["club-command-centre", createClubCommandCentreJobSystem(commandCentreJobHandlers, { logger: devJobLogger })],
        ["club-ethics-conduct-compliance", createEthicsJobSystem(ethicsJobHandlers, { logger: devJobLogger })],
        ["club-events-hospitality-community-engagement", createCeventJobSystem(ceventJobHandlers, { logger: devJobLogger })],
        ["club-knowledge-standard-operating-procedures", createSopJobSystem(sopJobHandlers, { logger: devJobLogger })],
        ["club-structure-hierarchy-governance", createGovJobSystem(govJobHandlers, { logger: devJobLogger })],
        ["coaching-training-management", createCoachingTrainingJobSystem(coachingTrainingJobHandlers, { logger: devJobLogger })],
        ["communication-internal-collaboration", createCommsJobSystem(commsJobHandlers, { logger: devJobLogger })],
        ["contracts-transfers-registration", createCtrJobSystem(ctrJobHandlers, { logger: devJobLogger })],
        ["cross-department-dependency-engine", createDependencyEngineJobSystem(dependencyEngineJobHandlers, { logger: devJobLogger })],
        ["department-management", createDepartmentManagementJobSystem(departmentManagementJobHandlers, { logger: devJobLogger })],
        ["facilities-infrastructure-maintenance", createFacJobSystem(facJobHandlers, { logger: devJobLogger })],
        ["finance-budgets-club-expenditure", createFinJobSystem(finJobHandlers, { logger: devJobLogger })],
        ["fixture-matchweek-manager", createFixtureMatchweekJobSystem(fixtureMatchweekJobHandlers, { logger: devJobLogger })],
        ["injury-management-rehabilitation", createInjuryManagementJobSystem(injuryManagementJobHandlers, { logger: devJobLogger })],
        ["kit-equipment-management", createKitJobSystem(kitJobHandlers, { logger: devJobLogger })],
        ["match-officials-competition-administration", createCompJobSystem(compJobHandlers, { logger: devJobLogger })],
        ["matchday-operations-incident-centre", createMdayJobSystem(mdayJobHandlers, { logger: devJobLogger })],
        ["media-communications-management", createMediaJobSystem(mediaJobHandlers, { logger: devJobLogger })],
        ["media-marketing-club-communications", createMktgJobSystem(mktgJobHandlers, { logger: devJobLogger })],
        ["medical-performance-coordination", createMedicalPerformanceJobSystem(medicalPerformanceJobHandlers, { logger: devJobLogger })],
        ["nutrition-catering-management", createNutrJobSystem(nutrJobHandlers, { logger: devJobLogger })],
        ["player-discipline-fines-behaviour-management", createDiscJobSystem(discJobHandlers, { logger: devJobLogger })],
        ["player-performance-sports-science", createPerfSportsScienceJobSystem(perfSportsScienceJobHandlers, { logger: devJobLogger })],
        ["player-pr-personal-branding-reputation", createPprJobSystem(pprJobHandlers, { logger: devJobLogger })],
        ["player-relations-management", createRelJobSystem(relJobHandlers, { logger: devJobLogger })],
        ["player-welfare-personal-support", createWelfJobSystem(welfJobHandlers, { logger: devJobLogger })],
        ["recruitment-scouting-talent-identification", createRecruitJobSystem(recruitJobHandlers, { logger: devJobLogger })],
        ["season-planning-long-term-strategy", createSeasonJobSystem(seasonJobHandlers, { logger: devJobLogger })],
        ["security-safety-risk-management", createSecJobSystem(secJobHandlers, { logger: devJobLogger })],
        ["squad-player-coordination", createSquadJobSystem(squadJobHandlers, { logger: devJobLogger })],
        ["staff-management-human-resources", createHrJobSystem(hrJobHandlers, { logger: devJobLogger })],
        ["suspension-player-eligibility-management", createEligJobSystem(eligJobHandlers, { logger: devJobLogger })],
        ["tactical-strategy-decision-management", createTactJobSystem(tactJobHandlers, { logger: devJobLogger })],
        ["team-culture-social-activities-team-bonding", createCultureJobSystem(cultureJobHandlers, { logger: devJobLogger })],
        ["travel-accommodation-relocation", createAccomJobSystem(accomJobHandlers, { logger: devJobLogger })],
        ["travel-logistics-management", createLogiJobSystem(logiJobHandlers, { logger: devJobLogger })],
      ]
    : [];

// Module name -> job system, for the dev-only /dev/jobs endpoints.
const devJobSystems = new Map<string, DevJobSystem>();
if (academyJobs) {
  devJobSystems.set("academy-youth-development", academyJobs);
}
for (const [name, jobs] of moduleJobSystems) {
  devJobSystems.set(name, jobs);
}
if (moduleJobSystems.length > 0) {
  console.log(
    `Module job systems registered (${moduleJobSystems.length} modules)`,
  );
}

// Scheduled jobs run once PER CLUB inside runWithClubContext so RLS
// sees app.club_id. Clubs are CLUB_ID/CLUB_IDS plus every club with
// an active member in platform_forge_user_access, re-resolved on each
// run (see club-job-scheduler.ts); the per-module JobScheduler
// classes are left for tests and single-tenant use.
const clubIdResolver =
  database && devJobSystems.size > 0
    ? createClubIdResolver(
        scheduledClubIds(),
        async () => {
          const db = await getDatabaseClient();
          const result = await db.query<{ club_ref: string }>(
            `SELECT DISTINCT club_ref
             FROM platform_forge_user_access
             WHERE is_active = true`,
          );
          return result.rows.map((row) => row.club_ref);
        },
        devJobLogger,
      )
    : null;

const clubJobScheduler =
  database && devJobSystems.size > 0 && clubIdResolver
    ? new ClubJobScheduler(devJobSystems, clubIdResolver, {
        logger: devJobLogger,
      })
    : null;
clubJobScheduler?.start();
if (process.env.NODE_ENV !== "production" && devJobSystems.size > 0) {
  registerDevJobs(app, devJobSystems);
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

// Central shared event relay: drains every module outbox for the
// cross-department consumers in shared/events (shared audit
// today). Module relays keep owning module-local consumers and
// their published_at/status columns; the shared relay tracks its
// own per-row state in shared_event_relay_attempts/_log and
// delivers through processed_events + shared_event_dead_letters.
// It runs once per club inside runWithClubContext so RLS sees
// app.club_id, on the same club set as the job scheduler.
let sharedRelayRuntime: {
  relay: { runOnce(clubId: string): Promise<unknown> };
  db: Awaited<ReturnType<typeof import("./features/academy-youth-development/database/index.ts").getDatabaseClient>>;
} | null = null;
let sharedRelayRunning = false;

const sharedEventRelayTimer =
  database && process.env.MODULES_JOBS_ENABLED !== "false" && clubIdResolver
    ? setInterval(async () => {
        if (sharedRelayRunning) return;
        sharedRelayRunning = true;
        try {
          if (!sharedRelayRuntime) {
            const { createSharedEventRuntime } = await import(
              "./shared/events/runtime.ts"
            );
            const { getDatabaseClient } = await import(
              "./features/academy-youth-development/database/index.ts"
            );
            const db = await getDatabaseClient();
            const runtime = createSharedEventRuntime(db);
            // Event-triggered automation rule engine: evaluates
            // every relayed domain event against enabled rules.
            const { automationConsumerRegistration } = await import(
              "./features/ai-manager-automation/events/consumer.ts"
            );
            runtime.registry.register(
              automationConsumerRegistration(db as never),
            );
            sharedRelayRuntime = {
              relay: runtime.relay,
              db,
            };
          }
          for (const clubId of await clubIdResolver()) {
            await runWithClubContext(clubId, async () => {
              await sharedRelayRuntime!.relay.runOnce(clubId);
              // Overdue task escalation rides the same per-club
              // tick: unfinished tasks past their due date are
              // escalated once (priority lift + notification).
              const { SharedTaskService } = await import(
                "./shared/operations/services.ts"
              );
              await new SharedTaskService(sharedRelayRuntime!.db)
                .escalateOverdue(clubId);
              // External notification delivery (email/push): send
              // due deliveries, retry failures, dead-letter.
              const { NotificationDeliveryService } = await import(
                "./shared/operations/delivery.ts"
              );
              await new NotificationDeliveryService(sharedRelayRuntime!.db)
                .processPending(clubId);
            });
          }
        } catch (error) {
          console.error("Shared event relay tick failed:", error);
          sharedRelayRuntime = null; // rebuild on next tick
        } finally {
          sharedRelayRunning = false;
        }
      }, 15_000)
    : null;
sharedEventRelayTimer?.unref();

// Drain in-flight requests, then close the pool, before exiting.
async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    academyJobs?.stop();
    clubJobScheduler?.stop();
    if (outboxRelayTimer) clearInterval(outboxRelayTimer);
    if (sharedEventRelayTimer) clearInterval(sharedEventRelayTimer);
    await closeDatabase();
    await database?.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

export default app;
