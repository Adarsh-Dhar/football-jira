export interface HealthCheckResult {
  provider: string;
  configured: boolean;
  healthy?: boolean;
  message?: string;
  checkedAt: string;
}

export interface ProviderPort {
  readonly provider: string;

  healthCheck(): Promise<HealthCheckResult>;
}

export abstract class ContractOnlyProvider implements ProviderPort {
  abstract readonly provider: string;

  async healthCheck(): Promise<HealthCheckResult> {
    return {
      provider: this.provider,
      configured: false,
      healthy: false,
      message:
        "Provider-specific adapter is not implemented until the club selects a vendor and supplies its API contract.",
      checkedAt: new Date().toISOString(),
    };
  }
}
