import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

export interface OfficialPlayerRegistration {
  externalReference: string;
  status: string;

  eligibility?:
    | "eligible"
    | "ineligible"
    | "unknown";

  validFrom?: string;
  validUntil?: string;
}

export interface GoverningBodyPort {
  getPlayerRegistration(
    clubPlayerReference: string,
  ): Promise<OfficialPlayerRegistration | null>;

  submitRegistration?(
    input: Record<string, unknown>,
  ): Promise<OfficialPlayerRegistration>;

  checkEligibility(
    clubPlayerReference: string,
    competitionId: string,
  ): Promise<OfficialPlayerRegistration>;
}

export interface CompetitionPort {
  getFixtures(
    teamExternalId: string,
    from?: string,
    to?: string,
  ): Promise<unknown[]>;

  getCompetitionEligibility(
    playerExternalId: string,
    competitionId: string,
  ): Promise<OfficialPlayerRegistration>;
}

export class UnconfiguredGoverningBodyProvider
  extends ContractOnlyProvider
  implements GoverningBodyPort
{
  readonly provider = "governing-body-registration";

  async getPlayerRegistration(): Promise<null> {
    throw new Error(
      "Select the FA/County FA/league system and obtain authorised API access first",
    );
  }

  async checkEligibility(): Promise<OfficialPlayerRegistration> {
    throw new Error(
      "Governing-body adapter is not configured",
    );
  }
}

export class UnconfiguredCompetitionProvider
  extends ContractOnlyProvider
  implements CompetitionPort
{
  readonly provider = "competition-system";

  async getFixtures(): Promise<unknown[]> {
    throw new Error(
      "Select the competition platform and obtain its API contract first",
    );
  }

  async getCompetitionEligibility(): Promise<OfficialPlayerRegistration> {
    throw new Error(
      "Competition adapter is not configured",
    );
  }
}
