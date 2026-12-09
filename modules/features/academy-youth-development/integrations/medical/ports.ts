import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

/**
 * Operational availability only.
 * Do not expose diagnoses or treatment notes here.
 */
export interface PlayerAvailabilitySummary {
  externalPlayerReference: string;

  availability:
    | "available"
    | "restricted"
    | "unavailable"
    | "awaiting_review"
    | "unknown";

  restrictions?: string[];
  validUntil?: string;
  reviewedAt?: string;
}

export interface MedicalAvailabilityProviderPort {
  getAvailability(
    externalPlayerReference: string,
  ): Promise<PlayerAvailabilitySummary>;
}

export interface RehabilitationProviderPort {
  getRehabMilestones(
    externalPlayerReference: string,
  ): Promise<
    Array<{
      milestone: string;
      status: string;
      targetDate?: string;
    }>
  >;
}

export interface WellnessProviderPort {
  getApprovedWellnessSummary(
    externalPlayerReference: string,
    from: string,
    to: string,
  ): Promise<
    Record<string, number | string | boolean>
  >;
}

export class UnconfiguredMedicalProvider
  extends ContractOnlyProvider
  implements MedicalAvailabilityProviderPort
{
  readonly provider = "medical-availability";

  async getAvailability(): Promise<PlayerAvailabilitySummary> {
    throw new Error(
      "Select the clinical system and agree a minimum-necessary data interface",
    );
  }
}

export class UnconfiguredRehabilitationProvider
  extends ContractOnlyProvider
  implements RehabilitationProviderPort
{
  readonly provider = "rehabilitation";

  async getRehabMilestones(): Promise<
    Array<{
      milestone: string;
      status: string;
      targetDate?: string;
    }>
  > {
    throw new Error(
      "Select rehabilitation platform and API contract",
    );
  }
}

export class UnconfiguredWellnessProvider
  extends ContractOnlyProvider
  implements WellnessProviderPort
{
  readonly provider = "wellness";

  async getApprovedWellnessSummary(): Promise<
    Record<string, number | string | boolean>
  > {
    throw new Error(
      "Select wellness provider and define approved data fields",
    );
  }
}
