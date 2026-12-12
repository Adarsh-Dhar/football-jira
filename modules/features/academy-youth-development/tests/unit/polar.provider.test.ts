import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

import {
  PolarAccessLinkClient,
  PolarWearableProvider,
} from "../../integrations/performance/polar.client.ts";

const ENV_KEYS = [
  "POLAR_CLIENT_ID",
  "POLAR_CLIENT_SECRET",
  "POLAR_REDIRECT_URL",
  "POLAR_ACCESS_TOKEN",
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

function configurePolar() {
  process.env.POLAR_CLIENT_ID = "client-id";
  process.env.POLAR_CLIENT_SECRET = "client-secret";
  process.env.POLAR_REDIRECT_URL = "https://example.com/polar/callback";
  process.env.POLAR_ACCESS_TOKEN = "user-access-token";
}

const EXERCISE = {
  id: "2AC312F",
  upload_time: "2008-10-13T10:40:02.000Z",
  polar_user: "https://www.polaraccesslink.com/v3/users/475",
  device: "Polar M400",
  start_time: "2008-10-13T08:00:00.000Z",
  duration: "PT2H44M",
  calories: 530,
  distance: 1600,
  heart_rate: { average: 129, maximum: 147 },
  sport: "RUNNING",
  heart_rate_zones: [
    { index: 1, "lower-limit": 110, "upper-limit": 130, "in-zone": "PT4S" },
  ],
};

describe("PolarAccessLinkClient", () => {
  it("builds the authorization URL with client id and redirect", () => {
    const client = new PolarAccessLinkClient({
      clientId: "client-id",
      clientSecret: "client-secret",
      redirectUrl: "https://example.com/callback",
    });

    const url = new URL(client.authorizationUrl({ state: "abc" }));

    assert.equal(
      url.origin + url.pathname,
      "https://flow.polar.com/oauth2/authorization",
    );
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("client_id"), "client-id");
    assert.equal(
      url.searchParams.get("redirect_uri"),
      "https://example.com/callback",
    );
    assert.equal(url.searchParams.get("state"), "abc");
  });

  it("exchanges an authorization code at the token endpoint", async () => {
    stubFetch(() => ({
      access_token: "token-1",
      token_type: "bearer",
      expires_in: 31535999,
      x_user_id: 10579,
    }));

    const client = new PolarAccessLinkClient({
      clientId: "client-id",
      clientSecret: "client-secret",
      redirectUrl: "https://example.com/callback",
    });

    const result = await client.exchangeCode("auth-code");

    assert.equal(result.access_token, "token-1");

    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].url,
      "https://polarremote.com/v2/oauth2/token",
    );

    const headers = new Headers(calls[0].init?.headers);
    assert.equal(
      headers.get("authorization"),
      `Basic ${Buffer.from("client-id:client-secret").toString("base64")}`,
    );

    const body = String(calls[0].init?.body);
    assert.ok(body.includes("grant_type=authorization_code"));
    assert.ok(body.includes("code=auth-code"));
    assert.ok(body.includes("redirect_uri="));
  });

  it("registers a user with the member-id payload", async () => {
    stubFetch(() => ({
      "polar-user-id": 2278512,
      "member-id": "academy-player-1",
    }));

    const client = new PolarAccessLinkClient({
      clientId: "client-id",
      clientSecret: "client-secret",
    });

    const user = await client.registerUser(
      "user-token",
      "academy-player-1",
    );

    assert.equal(user["polar-user-id"], 2278512);

    const headers = new Headers(calls[0].init?.headers);
    assert.equal(
      headers.get("authorization"),
      "Bearer user-token",
    );

    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
      "member-id": "academy-player-1",
    });
  });
});

describe("PolarWearableProvider", () => {
  it("reports configured:false when env vars are missing", async () => {
    stubFetch(() => {
      throw new Error("fetch must not be called");
    });

    const provider = new PolarWearableProvider();
    const health = await provider.healthCheck();

    assert.equal(health.provider, "polar");
    assert.equal(health.configured, false);
    assert.equal(health.healthy, false);
    assert.equal(calls.length, 0);
  });

  it("pings /v3/notifications with client credentials when configured", async () => {
    configurePolar();

    stubFetch(() => ({
      "available-user-data": [],
    }));

    const provider = new PolarWearableProvider();
    const health = await provider.healthCheck();

    assert.equal(health.configured, true);
    assert.equal(health.healthy, true);

    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].url,
      "https://www.polaraccesslink.com/v3/notifications",
    );

    const headers = new Headers(calls[0].init?.headers);
    assert.equal(
      headers.get("authorization"),
      `Basic ${Buffer.from("client-id:client-secret").toString("base64")}`,
    );
  });

  it("reports unhealthy when the notifications ping fails", async () => {
    configurePolar();

    globalThis.fetch = (async () => {
      return new Response("denied", { status: 403 });
    }) as typeof fetch;

    const provider = new PolarWearableProvider();
    const health = await provider.healthCheck();

    assert.equal(health.configured, true);
    assert.equal(health.healthy, false);
    assert.ok(health.message);
  });

  it("maps an exercise detail to athlete metrics", async () => {
    configurePolar();

    stubFetch(() => ({ ...EXERCISE, heart_rate_zones: EXERCISE.heart_rate_zones }));

    const provider = new PolarWearableProvider();
    const metrics = await provider.getSessionMetrics("2AC312F");

    assert.equal(calls[0].url, "https://www.polaraccesslink.com/v3/exercises/2AC312F?zones=true");

    const byMetric = new Map(metrics.map((m) => [m.metric, m]));

    assert.equal(byMetric.get("distance")?.value, 1600);
    assert.equal(byMetric.get("distance")?.unit, "m");
    assert.equal(byMetric.get("calories")?.value, 530);
    assert.equal(byMetric.get("duration")?.value, 9840);
    assert.equal(byMetric.get("avg_heart_rate")?.value, 129);
    assert.equal(byMetric.get("max_heart_rate")?.value, 147);
    assert.equal(byMetric.get("hr_zone_1_time")?.value, 4);

    for (const metric of metrics) {
      assert.equal(metric.externalAthleteId, "475");
      assert.equal(metric.sessionExternalId, "2AC312F");
      assert.equal(metric.measuredAt, EXERCISE.start_time);
    }
  });

  it("filters athlete exercises by user and date range", async () => {
    configurePolar();

    stubFetch(() => [
      EXERCISE,
      {
        ...EXERCISE,
        id: "OTHER",
        polar_user: "https://www.polaraccesslink.com/v3/users/999",
        start_time: "2008-10-12T08:00:00.000Z",
      },
      {
        ...EXERCISE,
        id: "OLD",
        start_time: "2008-09-01T08:00:00.000Z",
      },
    ]);

    const provider = new PolarWearableProvider();
    const metrics = await provider.getAthleteMetrics(
      "475",
      "2008-10-01",
      "2008-10-31",
    );

    const sessions = new Set(
      metrics.map((m) => m.sessionExternalId),
    );

    assert.deepEqual([...sessions], ["2AC312F"]);
    assert.equal(calls[0].url, "https://www.polaraccesslink.com/v3/exercises");
  });

  it("requires POLAR_ACCESS_TOKEN for data calls", async () => {
    process.env.POLAR_CLIENT_ID = "client-id";
    process.env.POLAR_CLIENT_SECRET = "client-secret";
    process.env.POLAR_REDIRECT_URL = "https://example.com/callback";

    stubFetch(() => {
      throw new Error("fetch must not be called");
    });

    const provider = new PolarWearableProvider();

    await assert.rejects(
      provider.getSessionMetrics("2AC312F"),
      /POLAR_ACCESS_TOKEN/,
    );
    assert.equal(calls.length, 0);
  });
});
