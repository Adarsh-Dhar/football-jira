import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

export interface AthleteMetric {
  externalAthleteId: string;
  metric: string;
  value: number;
  unit: string;
  measuredAt: string;
  sessionExternalId?: string;
}

export interface WearableProviderPort {
  getSessionMetrics(
    sessionExternalId: string,
  ): Promise<AthleteMetric[]>;

  getAthleteMetrics(
    externalAthleteId: string,
    from: string,
    to: string,
  ): Promise<AthleteMetric[]>;
}

export interface TestingEquipmentPort {
  getTestResults(
    externalTestId: string,
  ): Promise<AthleteMetric[]>;
}

export interface AthleteManagementPort {
  syncAthlete(input: {
    externalAthleteId?: string;
    academyPlayerId: string;
    displayName: string;
  }): Promise<{
    externalAthleteId: string;
  }>;
}

export class UnconfiguredWearableProvider
  extends ContractOnlyProvider
  implements WearableProviderPort
{
  readonly provider = "wearables";

  async getSessionMetrics(): Promise<AthleteMetric[]> {
    throw new Error(
      "Select GPS/heart-rate provider and obtain its API contract",
    );
  }

  async getAthleteMetrics(): Promise<AthleteMetric[]> {
    throw new Error(
      "Wearable adapter is not configured",
    );
  }
}

export class UnconfiguredTestingEquipmentProvider
  extends ContractOnlyProvider
  implements TestingEquipmentPort
{
  readonly provider = "testing-equipment";

  async getTestResults(): Promise<AthleteMetric[]> {
    throw new Error(
      "Select the timing-gate/force-plate/testing vendor and its protocol",
    );
  }
}

export class UnconfiguredAthleteManagementProvider
  extends ContractOnlyProvider
  implements AthleteManagementPort
{
  readonly provider = "athlete-management-system";

  async syncAthlete(): Promise<{
    externalAthleteId: string;
  }> {
    throw new Error(
      "Select the athlete-management provider first",
    );
  }
}
