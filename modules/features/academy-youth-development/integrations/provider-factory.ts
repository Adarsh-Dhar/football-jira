import { optionalEnv } from "./common/env.ts";

import {
  UnconfiguredMedicalProvider,
  UnconfiguredRehabilitationProvider,
  UnconfiguredWellnessProvider,
  type MedicalAvailabilityProviderPort,
  type RehabilitationProviderPort,
  type WellnessProviderPort,
} from "./medical/ports.ts";

import {
  UnconfiguredWearableProvider,
  UnconfiguredTestingEquipmentProvider,
  UnconfiguredAthleteManagementProvider,
  type WearableProviderPort,
  type TestingEquipmentPort,
  type AthleteManagementPort,
} from "./performance/ports.ts";

import { PolarWearableProvider } from "./performance/polar.client.ts";

import {
  UnconfiguredGoverningBodyProvider,
  UnconfiguredCompetitionProvider,
  type GoverningBodyPort,
  type CompetitionPort,
} from "./football/ports.ts";

import { FootballDataCompetitionProvider } from "./football/football-data.client.ts";

import {
  UnconfiguredDbsProvider,
  UnconfiguredQualificationProvider,
  type DbsCheckProviderPort,
  type QualificationProviderPort,
} from "./staff-verification/ports.ts";

import {
  UnconfiguredNutritionProvider,
  UnconfiguredCateringProvider,
  UnconfiguredTravelProvider,
  UnconfiguredHrProvider,
  UnconfiguredCrmProvider,
  UnconfiguredAccountingProvider,
  UnconfiguredInventoryProvider,
  type NutritionProviderPort,
  type CateringProviderPort,
  type TravelProviderPort,
  type HrProviderPort,
  type CrmProviderPort,
  type AccountingProviderPort,
  type InventoryProviderPort,
} from "./operations/ports.ts";

import {
  UnconfiguredAnalyticsSink,
  UnconfiguredAiSummaryProvider,
  type AnalyticsSinkPort,
  type AiSummaryProviderPort,
} from "./analytics/ports.ts";

import {
  UnconfiguredDocumentVerificationProvider,
  type DocumentVerificationPort,
} from "./documents/verification.port.ts";

import {
  LocalMedicalAvailabilityProvider,
  LocalRehabilitationProvider,
  LocalWellnessProvider,
  LocalWearableProvider,
  LocalTestingEquipmentProvider,
  LocalAthleteManagementProvider,
  LocalGoverningBodyProvider,
  LocalCompetitionProvider,
  LocalDbsProvider,
  LocalQualificationProvider,
  LocalNutritionProvider,
  LocalCateringProvider,
  LocalTravelProvider,
  LocalHrProvider,
  LocalCrmProvider,
  LocalAccountingProvider,
  LocalInventoryProvider,
  LocalAnalyticsSink,
  LocalAiSummaryProvider,
  LocalDocumentVerificationProvider,
} from "./local/local-providers.ts";

export type AcademyProviderMode = "contract" | "local";

/**
 * Provider ports that have no vendor client yet. Resolved via
 * ACADEMY_PROVIDER_MODE:
 *
 *   contract (default) - ContractOnlyProvider stubs that throw
 *                        a clear "select a vendor" error.
 *   local              - in-memory adapters so workflows run
 *                        end to end in development/tests.
 *
 * Ports with real clients (email, SMS, push, e-sign, storage,
 * calendar, payments, maps, football data, video) are created
 * by createAcademyIntegrations() in factory.ts instead.
 */
function allSet(...names: string[]): boolean {
  return names.every((name) => Boolean(optionalEnv(name)));
}

let providerSelectionLogged = false;

function selectionLabel(provider: unknown): string {
  if (
    provider instanceof UnconfiguredWearableProvider ||
    provider instanceof UnconfiguredCompetitionProvider
  ) {
    return "unconfigured";
  }

  return (provider as { provider?: string }).provider ?? "unknown";
}

function logProviderSelectionOnce(ports: AcademyProviderPorts): void {
  if (providerSelectionLogged) {
    return;
  }
  providerSelectionLogged = true;

  console.log(
    `academy-youth-development provider selection: ` +
      `wearables=${selectionLabel(ports.wearables)} ` +
      `competition=${selectionLabel(ports.competition)}`,
  );
}

export function academyProviderMode(): AcademyProviderMode {
  const mode = optionalEnv("ACADEMY_PROVIDER_MODE");
  if (mode === "local") {
    return "local";
  }
  if (mode === "contract" || !mode) {
    return "contract";
  }
  throw new Error(
    `ACADEMY_PROVIDER_MODE must be "contract" or "local", got "${mode}"`,
  );
}

export interface AcademyProviderPorts {
  medicalAvailability: MedicalAvailabilityProviderPort;
  rehabilitation: RehabilitationProviderPort;
  wellness: WellnessProviderPort;
  wearables: WearableProviderPort;
  testingEquipment: TestingEquipmentPort;
  athleteManagement: AthleteManagementPort;
  governingBody: GoverningBodyPort;
  competition: CompetitionPort;
  dbsChecks: DbsCheckProviderPort;
  qualificationVerification: QualificationProviderPort;
  nutrition: NutritionProviderPort;
  catering: CateringProviderPort;
  travelBooking: TravelProviderPort;
  hr: HrProviderPort;
  crm: CrmProviderPort;
  accounting: AccountingProviderPort;
  inventory: InventoryProviderPort;
  analytics: AnalyticsSinkPort;
  aiSummary: AiSummaryProviderPort;
  documentVerification: DocumentVerificationPort;
}

export function createAcademyProviderPorts(): AcademyProviderPorts {
  if (academyProviderMode() === "local") {
    const ports: AcademyProviderPorts = {
      medicalAvailability: new LocalMedicalAvailabilityProvider(),
      rehabilitation: new LocalRehabilitationProvider(),
      wellness: new LocalWellnessProvider(),
      wearables: new LocalWearableProvider(),
      testingEquipment: new LocalTestingEquipmentProvider(),
      athleteManagement: new LocalAthleteManagementProvider(),
      governingBody: new LocalGoverningBodyProvider(),
      competition: new LocalCompetitionProvider(),
      dbsChecks: new LocalDbsProvider(),
      qualificationVerification: new LocalQualificationProvider(),
      nutrition: new LocalNutritionProvider(),
      catering: new LocalCateringProvider(),
      travelBooking: new LocalTravelProvider(),
      hr: new LocalHrProvider(),
      crm: new LocalCrmProvider(),
      accounting: new LocalAccountingProvider(),
      inventory: new LocalInventoryProvider(),
      analytics: new LocalAnalyticsSink(),
      aiSummary: new LocalAiSummaryProvider(),
      documentVerification: new LocalDocumentVerificationProvider(),
    };

    logProviderSelectionOnce(ports);
    return ports;
  }

  const ports: AcademyProviderPorts = {
    medicalAvailability: new UnconfiguredMedicalProvider(),
    rehabilitation: new UnconfiguredRehabilitationProvider(),
    wellness: new UnconfiguredWellnessProvider(),
    wearables: allSet(
      "POLAR_CLIENT_ID",
      "POLAR_CLIENT_SECRET",
      "POLAR_REDIRECT_URL",
    )
      ? new PolarWearableProvider()
      : new UnconfiguredWearableProvider(),
    testingEquipment: new UnconfiguredTestingEquipmentProvider(),
    athleteManagement: new UnconfiguredAthleteManagementProvider(),
    governingBody: new UnconfiguredGoverningBodyProvider(),
    competition: allSet("FOOTBALL_DATA_API_KEY")
      ? new FootballDataCompetitionProvider()
      : new UnconfiguredCompetitionProvider(),
    dbsChecks: new UnconfiguredDbsProvider(),
    qualificationVerification: new UnconfiguredQualificationProvider(),
    nutrition: new UnconfiguredNutritionProvider(),
    catering: new UnconfiguredCateringProvider(),
    travelBooking: new UnconfiguredTravelProvider(),
    hr: new UnconfiguredHrProvider(),
    crm: new UnconfiguredCrmProvider(),
    accounting: new UnconfiguredAccountingProvider(),
    inventory: new UnconfiguredInventoryProvider(),
    analytics: new UnconfiguredAnalyticsSink(),
    aiSummary: new UnconfiguredAiSummaryProvider(),
    documentVerification:
      new UnconfiguredDocumentVerificationProvider(),
  };

  logProviderSelectionOnce(ports);
  return ports;
}
