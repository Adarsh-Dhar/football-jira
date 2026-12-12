import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

import {
  FootballDataClient,
  FootballDataCompetitionProvider,
} from "../../integrations/football/football-data.client.ts";

const ENV_KEYS = [
  "FOOTBALL_DATA_API_KEY",
  "FOOTBALL_DATA_BASE_URL",
];

const savedEnv = new Map<string, string | undefined>();
const realFetch = globalThis.fetch;

let calls: { url: string; init?: RequestInit }[] = [];

function stubFetch(
  handler: (url: string, init?: RequestInit) => unknown,
) {
  calls = [];

  globalThis.fetch = (async (
    input: string | URL | Request,
    init?: RequestInit,
  ) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    calls.push({ url, init });

    const body = handler(url, init);

    return new Response(JSON.stringify(body ?? {}), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
}

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv.set(key, process.env[key]);
    delete process.env[key];
  }
});

afterEach(() => {
  globalThis.fetch = realFetch;

  for (const key of ENV_KEYS) {
    const value = savedEnv.get(key);

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("FootballDataClient", () => {
  it("requests team matches with date filters and auth header", async () => {
    stubFetch(() => ({
      matches: [{ id: 1 }, { id: 2 }],
      resultSet: { count: 2 },
    }));

    const client = new FootballDataClient({ apiKey: "test-key" });

    const result = await client.teamMatches("583", {
      dateFrom: "2026-08-01",
      dateTo: "2026-08-31",
    });

    assert.equal(result.matches?.length, 2);

    const url = new URL(calls[0].url);
    assert.equal(
      url.origin + url.pathname,
      "https://api.football-data.org/v4/teams/583/matches",
    );
    assert.equal(url.searchParams.get("dateFrom"), "2026-08-01");
    assert.equal(url.searchParams.get("dateTo"), "2026-08-31");

    const headers = new Headers(calls[0].init?.headers);
    assert.equal(headers.get("x-auth-token"), "test-key");
  });

  it("rate limits requests to 10 per minute", async () => {
    stubFetch(() => ({ competitions: [] }));

    const client = new FootballDataClient({
      apiKey: "test-key",
      rateLimitWindowMs: 200,
    });

    const start = Date.now();

    for (let i = 0; i < 11; i += 1) {
      await client.competitions({ limit: 1 });
    }

    const elapsed = Date.now() - start;

    assert.equal(calls.length, 11);
    assert.ok(
      elapsed >= 100,
      `expected the 11th request to wait for the window, elapsed ${elapsed}ms`,
    );
  });

  it("propagates 429 responses as retryable errors", async () => {
    globalThis.fetch = (async () => {
      calls.push({ url: "https://api.football-data.org/v4/competitions" });
      return new Response(JSON.stringify({ message: "rate limited" }), {
        status: 429,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    const client = new FootballDataClient({
      apiKey: "test-key",
      baseUrl: "https://api.football-data.org/v4",
    });

    // http-client retries 429s (honoring retry-after) and finally
    // throws an IntegrationError carrying the 429 status.
    await assert.rejects(client.competitions(), (error: unknown) => {
      assert.equal((error as { status?: number }).status, 429);
      return true;
    });
  });
});

describe("FootballDataCompetitionProvider", () => {
  it("reports configured:false when FOOTBALL_DATA_API_KEY is missing", async () => {
    stubFetch(() => {
      throw new Error("fetch must not be called");
    });

    const provider = new FootballDataCompetitionProvider();
    const health = await provider.healthCheck();

    assert.equal(health.provider, "football-data.org");
    assert.equal(health.configured, false);
    assert.equal(health.healthy, false);
    assert.equal(calls.length, 0);
  });

  it("pings /competitions for health when configured", async () => {
    process.env.FOOTBALL_DATA_API_KEY = "test-key";

    stubFetch(() => ({ competitions: [{ id: 1 }] }));

    const provider = new FootballDataCompetitionProvider();
    const health = await provider.healthCheck();

    assert.equal(health.configured, true);
    assert.equal(health.healthy, true);
    assert.equal(calls.length, 1);

    const url = new URL(calls[0].url);
    assert.equal(url.pathname, "/v4/competitions");
    assert.equal(url.searchParams.get("limit"), "1");
  });

  it("returns the matches array from getFixtures", async () => {
    process.env.FOOTBALL_DATA_API_KEY = "test-key";

    stubFetch(() => ({
      matches: [{ id: 10 }, { id: 11 }],
    }));

    const provider = new FootballDataCompetitionProvider();
    const fixtures = await provider.getFixtures(
      "583",
      "2026-08-01",
      "2026-08-31",
    );

    assert.equal(fixtures.length, 2);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url.includes("/teams/583/matches"));
    assert.ok(calls[0].url.includes("dateFrom=2026-08-01"));
    assert.ok(calls[0].url.includes("dateTo=2026-08-31"));
  });

  it("refuses to answer eligibility queries", async () => {
    process.env.FOOTBALL_DATA_API_KEY = "test-key";

    const provider = new FootballDataCompetitionProvider();

    await assert.rejects(
      provider.getCompetitionEligibility("p-1", "PL"),
      /does not expose player eligibility/,
    );
  });
});
