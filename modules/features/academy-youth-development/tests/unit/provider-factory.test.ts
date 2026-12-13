import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

import { createAcademyProviderPorts } from "../../integrations/provider-factory.ts";
import { PolarWearableProvider } from "../../integrations/performance/polar.client.ts";
import { UnconfiguredWearableProvider } from "../../integrations/performance/ports.ts";
import { FootballDataCompetitionProvider } from "../../integrations/football/football-data.client.ts";
import { UnconfiguredCompetitionProvider } from "../../integrations/football/ports.ts";
import { LocalWearableProvider, LocalCompetitionProvider } from "../../integrations/local/local-providers.ts";

const ENV_KEYS = [
  "ACADEMY_PROVIDER_MODE",
  "POLAR_CLIENT_ID",
  "POLAR_CLIENT_SECRET",
  "POLAR_REDIRECT_URL",
  "FOOTBALL_DATA_API_KEY",
];

const savedEnv = new Map<string, string | undefined>();

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv.set(key, process.env[key]);
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = savedEnv.get(key);

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("createAcademyProviderPorts", () => {
  it("returns real providers when env keys are set", () => {
    process.env.POLAR_CLIENT_ID = "client-id";
    process.env.POLAR_CLIENT_SECRET = "client-secret";
    process.env.POLAR_REDIRECT_URL = "https://example.com/callback";
    process.env.FOOTBALL_DATA_API_KEY = "football-key";

    const ports = createAcademyProviderPorts();

    assert.ok(ports.wearables instanceof PolarWearableProvider);
    assert.ok(
      ports.competition instanceof FootballDataCompetitionProvider,
    );
  });

  it("returns unconfigured providers when env keys are missing", () => {
    const ports = createAcademyProviderPorts();

    assert.ok(ports.wearables instanceof UnconfiguredWearableProvider);
    assert.ok(
      ports.competition instanceof UnconfiguredCompetitionProvider,
    );
  });

  it("returns unconfigured wearables when only some Polar keys are set", () => {
    process.env.POLAR_CLIENT_ID = "client-id";
    process.env.POLAR_CLIENT_SECRET = "client-secret";

    const ports = createAcademyProviderPorts();

    assert.ok(ports.wearables instanceof UnconfiguredWearableProvider);
  });

  it("returns local providers when ACADEMY_PROVIDER_MODE=local", () => {
    process.env.ACADEMY_PROVIDER_MODE = "local";
    process.env.POLAR_CLIENT_ID = "client-id";
    process.env.POLAR_CLIENT_SECRET = "client-secret";
    process.env.POLAR_REDIRECT_URL = "https://example.com/callback";
    process.env.FOOTBALL_DATA_API_KEY = "football-key";

    const ports = createAcademyProviderPorts();

    assert.ok(ports.wearables instanceof LocalWearableProvider);
    assert.ok(ports.competition instanceof LocalCompetitionProvider);
  });
});
