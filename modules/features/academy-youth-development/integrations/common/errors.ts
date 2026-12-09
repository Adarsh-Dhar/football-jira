export class IntegrationError extends Error {
  readonly provider: string;
  readonly status?: number;
  readonly providerCode?: string;
  readonly retryable: boolean;
  readonly details?: unknown;

  constructor(input: {
    provider: string;
    message: string;
    status?: number;
    providerCode?: string;
    retryable?: boolean;
    details?: unknown;
    cause?: unknown;
  }) {
    super(input.message, { cause: input.cause });

    this.name = "IntegrationError";
    this.provider = input.provider;
    this.status = input.status;
    this.providerCode = input.providerCode;
    this.retryable = input.retryable ?? false;
    this.details = input.details;
  }
}

export class IntegrationNotConfiguredError extends IntegrationError {
  constructor(provider: string, missing: string[] = []) {
    super({
      provider,
      message: missing.length
        ? `${provider} integration is not configured. Missing: ${missing.join(", ")}`
        : `${provider} integration is not configured.`,
    });

    this.name = "IntegrationNotConfiguredError";
  }
}
