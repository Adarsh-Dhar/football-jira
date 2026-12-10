import { ContractOnlyProvider } from "../../../academy-youth-development/integrations/common/provider-port.ts";

/**
 * Ports for dedicated sports-science systems. This module
 * coordinates workflows and stores authorised summaries;
 * sensor analysis, GPS tracking and specialist load /
 * fatigue calculations belong to the external systems
 * behind these ports. Until a vendor is selected the
 * unconfigured adapters report themselves as such via
 * healthCheck().
 */

export interface SessionLoadSummary {
  externalSessionId: string;
  externalAthleteId: string;
  sessionDate: string;
  /** Authorised summary produced by the sports-science system. */
  loadValue?: number;
  loadUnit?: string;
  metricsRef?: string;
}

export interface MatchPerformanceSummary {
  externalMatchId: string;
  externalAthleteId: string;
  playedAt: string;
  /** Reference to the authoritative summary document. */
  summaryRef: string;
}

export interface SportsScienceDataPort {
  readonly provider: string;

  /** Pull authorised per-session load summaries. */
  getSessionLoadSummaries(input: {
    externalAthleteId: string;
    from: string;
    to: string;
  }): Promise<SessionLoadSummary[]>;

  /** Pull authorised per-match performance summaries. */
  getMatchSummaries(input: {
    externalAthleteId: string;
    from: string;
    to: string;
  }): Promise<MatchPerformanceSummary[]>;
}

export class UnconfiguredSportsScienceProvider
  extends ContractOnlyProvider
  implements SportsScienceDataPort
{
  readonly provider = "sports-science-system";

  async getSessionLoadSummaries(): Promise<SessionLoadSummary[]> {
    throw new Error(
      "Select the GPS/sports-science vendor and obtain its API contract",
    );
  }

  async getMatchSummaries(): Promise<MatchPerformanceSummary[]> {
    throw new Error(
      "Match performance summaries are produced by the club's sports-science system",
    );
  }
}
