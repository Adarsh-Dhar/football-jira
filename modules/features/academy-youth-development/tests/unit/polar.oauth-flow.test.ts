import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

import {
  PolarAccessLinkClient,
  PolarWearableProvider,
} from "../../integrations/performance/polar.client.ts";

const ENV_KEYS = [
  "POLAR_CLIENT_ID",
  "POLAR_CLIENT_SECRET",
  "POLAR_REDIRECT_URL",
  "POLAR_ACCESS_TOKEN",
  "POLAR_API_BASE_URL",
  "POLAR_AUTHORIZE_URL",
  "POLAR_TOKEN_URL",
];

const savedEnv = new Map<string, string | undefined>();

const ACCESS_TOKEN = "e2e-access-token";
const POLAR_USER_ID = 424242;

const EXERCISE = {
  id: "E2EEX1",
  upload_time: "2026-12-01T10:00:00.000Z",
  polar_user: `https://www.polaraccesslink.com/v3/users/${POLAR_USER_ID}`,
  device: "Polar Vantage V3",
  start_time: "2026-12-01T08:00:00.000Z",
  duration: "PT1H30M",
  calories: 612,
  distance: 10000,
  heart_rate: { average: 140, maximum: 171 },
  sport: "RUNNING",
};

let server: http.Server;
let baseUrl: string;

const requests: {
  method: string;
  url: string;
  authorization?: string;
  body: unknown;
}[] = [];

function readBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(raw);
      }
    });
  });
}

before(async () => {
  for (const key of ENV_KEYS) {
    savedEnv.set(key, process.env[key]);
    delete process.env[key];
  }

  server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const body = await readBody(req);

    requests.push({
      method: req.method ?? "",
      url: `${url.pathname}${url.search}`,
      authorization: req.headers.authorization,
      body,
    });

    const json = (status: number, payload: unknown) => {
      res.writeHead(status, {
        "content-type": "application/json",
      });
      res.end(JSON.stringify(payload));
    };

    if (
      req.method === "POST" &&
      url.pathname === "/v2/oauth2/token"
    ) {
      const expected = `Basic ${Buffer.from("e2e-client:e2e-secret").toString("base64")}`;

      if (req.headers.authorization !== expected) {
        return json(401, { error: "invalid_client" });
      }

      const params = new URLSearchParams(String(body));

      if (
        params.get("grant_type") !== "authorization_code" ||
        params.get("code") !== "e2e-auth-code"
      ) {
        return json(400, { error: "invalid_grant" });
      }

      return json(200, {
        access_token: ACCESS_TOKEN,
        token_type: "bearer",
        expires_in: 31536000,
        x_user_id: POLAR_USER_ID,
      });
    }

    if (
      req.method === "POST" &&
      url.pathname === "/v3/users"
    ) {
      if (req.headers.authorization !== `Bearer ${ACCESS_TOKEN}`) {
        return json(401, { error: "unauthorized" });
      }

      return json(200, {
        "polar-user-id": POLAR_USER_ID,
        "member-id": (body as { "member-id"?: string })?.["member-id"],
        "registration-date": "2026-12-12T00:00:00.000Z",
      });
    }

    if (
      req.method === "GET" &&
      url.pathname === "/v3/exercises"
    ) {
      if (req.headers.authorization !== `Bearer ${ACCESS_TOKEN}`) {
        return json(401, { error: "unauthorized" });
      }

      return json(200, [EXERCISE]);
    }

    if (
      req.method === "GET" &&
      url.pathname === "/v3/exercises/E2EEX1"
    ) {
      if (req.headers.authorization !== `Bearer ${ACCESS_TOKEN}`) {
        return json(401, { error: "unauthorized" });
      }

      return json(200, {
        ...EXERCISE,
        heart_rate_zones: [
          {
            index: 1,
            "in-zone": "PT30M",
          },
        ],
      });
    }

    if (
      req.method === "GET" &&
      url.pathname === "/v3/notifications"
    ) {
      const expected = `Basic ${Buffer.from("e2e-client:e2e-secret").toString("base64")}`;

      if (req.headers.authorization !== expected) {
        return json(401, { error: "unauthorized" });
      }

      return json(200, { "available-user-data": [] });
    }

    return json(404, { error: "not_found" });
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });

  for (const key of ENV_KEYS) {
    const value = savedEnv.get(key);

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("Polar AccessLink OAuth flow (end-to-end, local stub)", () => {
  it("completes authorize -> exchange -> register -> read metrics", async () => {
    process.env.POLAR_CLIENT_ID = "e2e-client";
    process.env.POLAR_CLIENT_SECRET = "e2e-secret";
    process.env.POLAR_REDIRECT_URL =
      "https://club.example.com/polar/callback";
    process.env.POLAR_API_BASE_URL = `${baseUrl}/v3`;
    process.env.POLAR_TOKEN_URL = `${baseUrl}/v2/oauth2/token`;
    process.env.POLAR_AUTHORIZE_URL = `${baseUrl}/oauth2/authorization`;

    const client = new PolarAccessLinkClient({
      clientId: "e2e-client",
      clientSecret: "e2e-secret",
      redirectUrl: process.env.POLAR_REDIRECT_URL,
      apiBaseUrl: process.env.POLAR_API_BASE_URL,
      tokenUrl: process.env.POLAR_TOKEN_URL,
      authorizeUrl: process.env.POLAR_AUTHORIZE_URL,
    });

    const authUrl = new URL(client.authorizationUrl());
    assert.equal(authUrl.searchParams.get("client_id"), "e2e-client");
    assert.equal(authUrl.searchParams.get("response_type"), "code");

    const token = await client.exchangeCode("e2e-auth-code");
    assert.equal(token.access_token, ACCESS_TOKEN);
    assert.equal(token.x_user_id, POLAR_USER_ID);

    const user = await client.registerUser(
      token.access_token,
      "academy-player-1",
    );
    assert.equal(user["polar-user-id"], POLAR_USER_ID);
    assert.equal(user["member-id"], "academy-player-1");

    process.env.POLAR_ACCESS_TOKEN = token.access_token;

    const provider = new PolarWearableProvider();

    const sessionMetrics =
      await provider.getSessionMetrics("E2EEX1");
    assert.ok(sessionMetrics.length > 0);
    assert.equal(
      sessionMetrics.find((m) => m.metric === "distance")?.value,
      10000,
    );
    assert.equal(
      sessionMetrics.find((m) => m.metric === "calories")?.unit,
      "kcal",
    );

    const athleteMetrics = await provider.getAthleteMetrics(
      String(POLAR_USER_ID),
      "2026-12-01",
      "2026-12-31",
    );
    assert.ok(athleteMetrics.length > 0);
    assert.ok(
      athleteMetrics.every(
        (m) => m.externalAthleteId === String(POLAR_USER_ID),
      ),
    );

    const health = await provider.healthCheck();
    assert.equal(health.configured, true);
    assert.equal(health.healthy, true);

    const tokenCall = requests.find(
      (r) => r.url === "/v2/oauth2/token",
    );
    assert.ok(tokenCall);
    assert.equal(
      tokenCall.authorization,
      `Basic ${Buffer.from("e2e-client:e2e-secret").toString("base64")}`,
    );

    const registerCall = requests.find(
      (r) => r.method === "POST" && r.url === "/v3/users",
    );
    assert.deepEqual(registerCall?.body, {
      "member-id": "academy-player-1",
    });
  });
});
