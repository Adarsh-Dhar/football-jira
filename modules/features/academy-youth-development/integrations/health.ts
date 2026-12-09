import { optionalEnv } from "./common/env.ts";
import type { HealthCheckResult } from "./common/provider-port.ts";
import { createAcademyIntegrations } from "./factory.ts";
import {
  createAcademyProviderPorts,
  type AcademyProviderPorts,
} from "./provider-factory.ts";
import { IntegrationError } from "./common/errors.ts";

interface HealthCheckable {
  healthCheck(): Promise<HealthCheckResult>;
}

function isHealthCheckable(
  value: unknown,
): value is HealthCheckable {
  return (
    typeof value === "object" &&
    value !== null &&
    "healthCheck" in value &&
    typeof (value as HealthCheckable).healthCheck === "function"
  );
}

const PORT_HEALTH_KEYS: Record<
  keyof AcademyProviderPorts,
  string
> = {
  medicalAvailability: "medical-availability",
  rehabilitation: "rehabilitation",
  wellness: "wellness",
  wearables: "wearables",
  testingEquipment: "testing-equipment",
  athleteManagement: "athlete-management",
  governingBody: "governing-body-registration",
  competition: "competition-system",
  dbsChecks: "dbs-check-provider",
  qualificationVerification: "coach-qualification-verification",
  nutrition: "nutrition",
  catering: "catering",
  travelBooking: "travel-booking",
  hr: "hr",
  crm: "crm",
  accounting: "accounting",
  inventory: "inventory",
  analytics: "analytics-warehouse",
  aiSummary: "ai-provider",
  documentVerification: "document-verification",
};

/**
 * Runs healthCheck() on every configured integration client
 * and every provider port. Unconfigured optional integrations
 * are reported as configured:false rather than probed.
 */
export async function checkAcademyIntegrationsHealth(): Promise<{
  results: HealthCheckResult[];
  healthy: boolean;
}> {
  const integrations = createAcademyIntegrations();
  const ports = createAcademyProviderPorts();

  const probes: Promise<HealthCheckResult>[] = [];

  for (const [name, client] of Object.entries(integrations)) {
    if (!client) {
      continue;
    }
    if (isHealthCheckable(client)) {
      probes.push(client.healthCheck());
    } else {
      probes.push(
        Promise.resolve({
          provider: name,
          configured: true,
          checkedAt: new Date().toISOString(),
          message: "Client has no healthCheck() implementation",
        }),
      );
    }
  }

  for (const [key, provider] of Object.entries(ports) as [
    keyof AcademyProviderPorts,
    unknown,
  ][]) {
    const label = PORT_HEALTH_KEYS[key];
    if (isHealthCheckable(provider)) {
      probes.push(
        provider.healthCheck().then((r) => ({
          ...r,
          provider: label,
        })),
      );
    } else {
      probes.push(
        Promise.resolve({
          provider: label,
          configured: false,
          healthy: false,
          message: "Provider port has no healthCheck()",
          checkedAt: new Date().toISOString(),
        }),
      );
    }
  }

  const results = await Promise.all(probes);

  return {
    results,
    healthy: results.every(
      (r) => r.configured !== false && r.healthy !== false,
    ),
  };
}

/**
 * Startup gate. Providers named in ACADEMY_REQUIRED_PROVIDERS
 * (comma-separated client keys, e.g. "email,messaging,storage")
 * must be configured; anything that fails its healthCheck is
 * reported. Throws IntegrationError listing every problem so
 * startup fails loudly.
 */
export async function assertRequiredAcademyProviders(): Promise<void> {
  const required = (optionalEnv("ACADEMY_REQUIRED_PROVIDERS") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (required.length === 0) {
    return;
  }

  const integrations = createAcademyIntegrations() as Record<
    string,
    unknown
  >;

  const known = new Set(Object.keys(integrations));
  const unknown = required.filter((name) => !known.has(name));
  const missing = required.filter(
    (name) => known.has(name) && integrations[name] == null,
  );

  const problems: string[] = [
    ...unknown.map(
      (name) =>
        `${name}: unknown provider (valid: ${[...known].join(", ")})`,
    ),
    ...missing.map(
      (name) => `${name}: required but not configured`,
    ),
  ];

  for (const name of required) {
    const client = integrations[name];
    if (client && isHealthCheckable(client)) {
      const result = await client.healthCheck();
      if (result.healthy === false) {
        problems.push(
          `${name}: health check failed - ${result.message ?? "unknown error"}`,
        );
      }
    }
  }

  if (problems.length > 0) {
    throw new IntegrationError({
      provider: "academy-integrations",
      message: `Required provider check failed: ${problems.join("; ")}`,
    });
  }
}
