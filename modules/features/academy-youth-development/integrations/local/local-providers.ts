import type { HealthCheckResult } from "../common/provider-port.ts";

import type {
  PlayerAvailabilitySummary,
  MedicalAvailabilityProviderPort,
  RehabilitationProviderPort,
  WellnessProviderPort,
} from "../medical/ports.ts";

import type {
  AthleteMetric,
  WearableProviderPort,
  TestingEquipmentPort,
  AthleteManagementPort,
} from "../performance/ports.ts";

import type {
  OfficialPlayerRegistration,
  GoverningBodyPort,
  CompetitionPort,
} from "../football/ports.ts";

import type {
  StaffCheckStatus,
  DbsCheckProviderPort,
  QualificationProviderPort,
} from "../staff-verification/ports.ts";

import type {
  NutritionProviderPort,
  CateringProviderPort,
  TravelProviderPort,
  HrProviderPort,
  CrmProviderPort,
  AccountingProviderPort,
  InventoryProviderPort,
} from "../operations/ports.ts";

import type {
  AnalyticsEvent,
  AnalyticsSinkPort,
  AiSummaryProviderPort,
} from "../analytics/ports.ts";

import type {
  DocumentVerificationRequest,
  DocumentVerificationResult,
  DocumentVerificationPort,
} from "../documents/verification.port.ts";

/**
 * Local in-memory adapters for the contract-only provider ports.
 *
 * These exist so workflows run end to end in development and
 * tests without a vendor. They are NOT production providers:
 *
 * - Medical returns availability status only. It never stores
 *   or returns diagnoses, treatment notes or clinical detail,
 *   per the module's minimum-necessary-data rule.
 * - Staff verification returns deterministic "pending"/"clear"
 *   results and must never be treated as a real DBS/FA check.
 * - State is process-local and resets on restart.
 *
 * Enable with ACADEMY_PROVIDER_MODE=local (see factory.ts).
 * Replace each adapter with a real client when a vendor is
 * chosen; consumers only see the port interface.
 */

function localHealth(provider: string): HealthCheckResult {
  return {
    provider,
    configured: true,
    healthy: true,
    checkedAt: new Date().toISOString(),
    message: "Local in-memory adapter (ACADEMY_PROVIDER_MODE=local)",
  };
}

function ref(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------------------------------------------------------------------
// medical - availability status only, never clinical detail
// ---------------------------------------------------------------------------

export class LocalMedicalAvailabilityProvider
  implements MedicalAvailabilityProviderPort
{
  readonly provider = "local-medical-availability";

  private readonly availability = new Map<
    string,
    PlayerAvailabilitySummary
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  /** Test/dev hook: set a player's availability summary. */
  setAvailability(summary: PlayerAvailabilitySummary): void {
    this.availability.set(
      summary.externalPlayerReference,
      summary,
    );
  }

  async getAvailability(
    externalPlayerReference: string,
  ): Promise<PlayerAvailabilitySummary> {
    return (
      this.availability.get(externalPlayerReference) ?? {
        externalPlayerReference,
        availability: "unknown",
      }
    );
  }
}

export class LocalRehabilitationProvider
  implements RehabilitationProviderPort
{
  readonly provider = "local-rehabilitation";

  private readonly milestones = new Map<
    string,
    Array<{
      milestone: string;
      status: string;
      targetDate?: string;
    }>
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  setMilestones(
    externalPlayerReference: string,
    milestones: Array<{
      milestone: string;
      status: string;
      targetDate?: string;
    }>,
  ): void {
    this.milestones.set(externalPlayerReference, milestones);
  }

  async getRehabMilestones(externalPlayerReference: string) {
    return this.milestones.get(externalPlayerReference) ?? [];
  }
}

export class LocalWellnessProvider implements WellnessProviderPort {
  readonly provider = "local-wellness";

  async healthCheck() {
    return localHealth(this.provider);
  }

  async getApprovedWellnessSummary(): Promise<
    Record<string, number | string | boolean>
  > {
    return {
      source: "local-adapter",
      note: "No approved wellness data source configured",
    };
  }
}

// ---------------------------------------------------------------------------
// performance / sports science
// ---------------------------------------------------------------------------

export class LocalWearableProvider implements WearableProviderPort {
  readonly provider = "local-wearables";

  private readonly sessionMetrics = new Map<
    string,
    AthleteMetric[]
  >();
  private readonly athleteMetrics = new Map<
    string,
    AthleteMetric[]
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  /** Test/dev hook: record metrics for a session. */
  recordSessionMetrics(
    sessionExternalId: string,
    metrics: AthleteMetric[],
  ): void {
    this.sessionMetrics.set(sessionExternalId, metrics);
    for (const metric of metrics) {
      const list =
        this.athleteMetrics.get(metric.externalAthleteId) ?? [];
      list.push(metric);
      this.athleteMetrics.set(metric.externalAthleteId, list);
    }
  }

  async getSessionMetrics(
    sessionExternalId: string,
  ): Promise<AthleteMetric[]> {
    return this.sessionMetrics.get(sessionExternalId) ?? [];
  }

  async getAthleteMetrics(
    externalAthleteId: string,
    from: string,
    to: string,
  ): Promise<AthleteMetric[]> {
    return (this.athleteMetrics.get(externalAthleteId) ?? []).filter(
      (m) => m.measuredAt >= from && m.measuredAt <= to,
    );
  }
}

export class LocalTestingEquipmentProvider
  implements TestingEquipmentPort
{
  readonly provider = "local-testing-equipment";

  private readonly results = new Map<string, AthleteMetric[]>();

  async healthCheck() {
    return localHealth(this.provider);
  }

  setTestResults(
    externalTestId: string,
    metrics: AthleteMetric[],
  ): void {
    this.results.set(externalTestId, metrics);
  }

  async getTestResults(
    externalTestId: string,
  ): Promise<AthleteMetric[]> {
    return this.results.get(externalTestId) ?? [];
  }
}

export class LocalAthleteManagementProvider
  implements AthleteManagementPort
{
  readonly provider = "local-athlete-management";

  private readonly athletes = new Map<
    string,
    { externalAthleteId: string; displayName: string }
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  async syncAthlete(input: {
    externalAthleteId?: string;
    academyPlayerId: string;
    displayName: string;
  }): Promise<{ externalAthleteId: string }> {
    const existing = input.externalAthleteId
      ? this.athletes.get(input.externalAthleteId)
      : [...this.athletes.values()].find(
          (a) => a.displayName === input.displayName,
        );
    const externalAthleteId =
      existing?.externalAthleteId ??
      input.externalAthleteId ??
      ref("athlete");
    this.athletes.set(externalAthleteId, {
      externalAthleteId,
      displayName: input.displayName,
    });
    return { externalAthleteId };
  }
}

// ---------------------------------------------------------------------------
// football data / governing bodies / competitions
// ---------------------------------------------------------------------------

export class LocalGoverningBodyProvider
  implements GoverningBodyPort
{
  readonly provider = "local-governing-body";

  private readonly registrations = new Map<
    string,
    OfficialPlayerRegistration
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  /** Test/dev hook: register a player reference. */
  registerPlayer(
    registration: OfficialPlayerRegistration,
  ): void {
    this.registrations.set(
      registration.externalReference,
      registration,
    );
  }

  async getPlayerRegistration(
    clubPlayerReference: string,
  ): Promise<OfficialPlayerRegistration | null> {
    return this.registrations.get(clubPlayerReference) ?? null;
  }

  async submitRegistration(
    input: Record<string, unknown>,
  ): Promise<OfficialPlayerRegistration> {
    const registration: OfficialPlayerRegistration = {
      externalReference: ref("reg"),
      status: "submitted",
      eligibility: "unknown",
      ...(input as Partial<OfficialPlayerRegistration>),
    };
    this.registrations.set(
      registration.externalReference,
      registration,
    );
    return registration;
  }

  async checkEligibility(
    clubPlayerReference: string,
    _competitionId: string,
  ): Promise<OfficialPlayerRegistration> {
    const existing =
      this.registrations.get(clubPlayerReference);
    if (!existing) {
      return {
        externalReference: clubPlayerReference,
        status: "unregistered",
        eligibility: "unknown",
      };
    }
    return {
      ...existing,
      eligibility: existing.eligibility ?? "unknown",
    };
  }
}

export class LocalCompetitionProvider implements CompetitionPort {
  readonly provider = "local-competition";

  private readonly fixtures = new Map<string, unknown[]>();
  private readonly eligibility = new Map<
    string,
    OfficialPlayerRegistration
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  setFixtures(teamExternalId: string, fixtures: unknown[]): void {
    this.fixtures.set(teamExternalId, fixtures);
  }

  setEligibility(
    playerExternalId: string,
    competitionId: string,
    result: OfficialPlayerRegistration,
  ): void {
    this.eligibility.set(`${playerExternalId}:${competitionId}`, result);
  }

  async getFixtures(
    teamExternalId: string,
    _from?: string,
    _to?: string,
  ): Promise<unknown[]> {
    return this.fixtures.get(teamExternalId) ?? [];
  }

  async getCompetitionEligibility(
    playerExternalId: string,
    competitionId: string,
  ): Promise<OfficialPlayerRegistration> {
    return (
      this.eligibility.get(
        `${playerExternalId}:${competitionId}`,
      ) ?? {
        externalReference: playerExternalId,
        status: "unknown",
        eligibility: "unknown",
      }
    );
  }
}

// ---------------------------------------------------------------------------
// staff verification - deterministic, never a real DBS/FA check
// ---------------------------------------------------------------------------

export class LocalDbsProvider implements DbsCheckProviderPort {
  readonly provider = "local-dbs";

  private readonly checks = new Map<
    string,
    StaffCheckStatus
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  async startCheck(input: {
    staffReference: string;
    checkType: string;
  }): Promise<StaffCheckStatus> {
    const status: StaffCheckStatus = {
      providerReference: ref("dbs"),
      status: "pending",
      checkedAt: new Date().toISOString(),
    };
    this.checks.set(status.providerReference, {
      ...status,
      // Remember which staff member this check belongs to via
      // the reference key used by getCheckStatus callers.
    });
    void input;
    return status;
  }

  async getCheckStatus(
    providerReference: string,
  ): Promise<StaffCheckStatus> {
    return (
      this.checks.get(providerReference) ?? {
        providerReference,
        status: "unknown",
      }
    );
  }

  /** Test/dev hook: force a check outcome. */
  resolveCheck(
    providerReference: string,
    status: StaffCheckStatus["status"],
  ): void {
    const existing = this.checks.get(providerReference);
    this.checks.set(providerReference, {
      providerReference,
      status,
      checkedAt: new Date().toISOString(),
      expiresAt: existing?.expiresAt,
    });
  }
}

export class LocalQualificationProvider
  implements QualificationProviderPort
{
  readonly provider = "local-qualification-verification";

  private readonly verified = new Set<string>();

  async healthCheck() {
    return localHealth(this.provider);
  }

  /** Test/dev hook: pre-approve a qualification reference. */
  approveQualification(
    staffReference: string,
    qualificationReference: string,
  ): void {
    this.verified.add(
      `${staffReference}:${qualificationReference}`,
    );
  }

  async verifyQualification(input: {
    staffReference: string;
    qualificationReference: string;
  }): Promise<StaffCheckStatus> {
    const key = `${input.staffReference}:${input.qualificationReference}`;
    return {
      providerReference: key,
      status: this.verified.has(key) ? "clear" : "pending",
      checkedAt: new Date().toISOString(),
    };
  }
}

// ---------------------------------------------------------------------------
// operations - nutrition, catering, travel, hr, crm, accounting, inventory
// ---------------------------------------------------------------------------

export class LocalNutritionProvider implements NutritionProviderPort {
  readonly provider = "local-nutrition";

  async healthCheck() {
    return localHealth(this.provider);
  }

  async getMealPlan(
    playerReference: string,
    date: string,
  ): Promise<unknown> {
    return {
      source: "local-adapter",
      playerReference,
      date,
      meals: [],
    };
  }
}

export class LocalCateringProvider implements CateringProviderPort {
  readonly provider = "local-catering";

  private readonly mealCounts = new Map<string, number>();

  async healthCheck() {
    return localHealth(this.provider);
  }

  async createMealCount(input: {
    eventReference: string;
    mealDate: string;
    headcount: number;
    dietaryCodes?: string[];
  }): Promise<{ externalReference: string }> {
    const externalReference = ref("mealcount");
    this.mealCounts.set(
      `${input.eventReference}:${input.mealDate}`,
      input.headcount,
    );
    return { externalReference };
  }
}

export class LocalTravelProvider implements TravelProviderPort {
  readonly provider = "local-travel";

  private readonly bookings = new Map<
    string,
    Record<string, unknown>
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  async createBooking(
    input: Record<string, unknown>,
  ): Promise<{ externalReference: string; status: string }> {
    const externalReference = ref("booking");
    this.bookings.set(externalReference, {
      ...input,
      status: "confirmed",
    });
    return { externalReference, status: "confirmed" };
  }

  async getBooking(reference: string): Promise<unknown> {
    return this.bookings.get(reference) ?? null;
  }
}

export class LocalHrProvider implements HrProviderPort {
  readonly provider = "local-hr";

  private readonly profiles = new Map<string, unknown>();

  async healthCheck() {
    return localHealth(this.provider);
  }

  /** Test/dev hook: store a staff profile. */
  setStaffProfile(staffReference: string, profile: unknown): void {
    this.profiles.set(staffReference, profile);
  }

  async getStaffProfile(staffReference: string): Promise<unknown> {
    return this.profiles.get(staffReference) ?? null;
  }
}

export class LocalCrmProvider implements CrmProviderPort {
  readonly provider = "local-crm";

  async healthCheck() {
    return localHealth(this.provider);
  }

  async createFamilyContact(
    input: Record<string, unknown>,
  ): Promise<{ externalReference: string }> {
    return { externalReference: ref("contact") };
  }
}

export class LocalAccountingProvider
  implements AccountingProviderPort
{
  readonly provider = "local-accounting";

  async healthCheck() {
    return localHealth(this.provider);
  }

  async createInvoice(
    input: Record<string, unknown>,
  ): Promise<{ externalReference: string; status: string }> {
    return {
      externalReference: ref("invoice"),
      status: "draft",
    };
  }
}

export class LocalInventoryProvider implements InventoryProviderPort {
  readonly provider = "local-inventory";

  private readonly stock = new Map<
    string,
    { externalItemId: string; quantity: number; unit?: string }
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  /** Test/dev hook: set stock levels. */
  setStockItem(item: {
    externalItemId: string;
    quantity: number;
    unit?: string;
  }): void {
    this.stock.set(item.externalItemId, item);
  }

  async getStockItem(externalItemId: string) {
    return (
      this.stock.get(externalItemId) ?? {
        externalItemId,
        quantity: 0,
      }
    );
  }
}

// ---------------------------------------------------------------------------
// analytics / AI
// ---------------------------------------------------------------------------

export class LocalAnalyticsSink implements AnalyticsSinkPort {
  readonly provider = "local-analytics";

  /** Events published during this process (test/dev inspection). */
  readonly published: AnalyticsEvent[][] = [];

  async healthCheck() {
    return localHealth(this.provider);
  }

  async publish(events: AnalyticsEvent[]): Promise<void> {
    this.published.push(events);
  }
}

export class LocalAiSummaryProvider implements AiSummaryProviderPort {
  readonly provider = "local-ai-summary";

  async healthCheck() {
    return localHealth(this.provider);
  }

  async summarize(input: {
    text: string;
    instruction: string;
  }): Promise<{ summary: string }> {
    // Deterministic placeholder: returns the leading portion of
    // the input so callers can exercise the pipeline. Never use
    // in production.
    return {
      summary: `[local-adapter] ${input.instruction}: ${input.text.slice(0, 200)}`,
    };
  }
}

// ---------------------------------------------------------------------------
// document verification
// ---------------------------------------------------------------------------

export class LocalDocumentVerificationProvider
  implements DocumentVerificationPort
{
  readonly provider = "local-document-verification";

  private readonly results = new Map<
    string,
    DocumentVerificationResult
  >();

  async healthCheck() {
    return localHealth(this.provider);
  }

  async submit(
    request: DocumentVerificationRequest,
  ): Promise<DocumentVerificationResult> {
    // Deterministic rule so tests are stable: identity-style
    // documents auto-verify, everything else goes to manual
    // review. No external service is contacted.
    const autoVerify = [
      "passport",
      "birth_certificate",
      "visa",
    ].includes(request.documentType.toLowerCase());
    const result: DocumentVerificationResult = {
      providerReference: ref("docverify"),
      status: autoVerify ? "verified" : "manual_review",
      checkedAt: new Date().toISOString(),
    };
    this.results.set(result.providerReference, result);
    return result;
  }

  async getStatus(
    providerReference: string,
  ): Promise<DocumentVerificationResult> {
    return (
      this.results.get(providerReference) ?? {
        providerReference,
        status: "unavailable",
      }
    );
  }
}
