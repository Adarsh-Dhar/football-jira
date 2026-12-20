import assert from "node:assert/strict";
import { describe, it } from "node:test";
import express from "express";

import { createRovoRouter } from "../../../../forge/rovo-routes.ts";
import type { AuthPrincipal } from "../../../club-command-centre/middleware/authenticate.ts";
import type { ScoutIntelligenceService } from "../../services/scout-intelligence.service.ts";

/**
 * Route-level coverage for the Scout Intelligence endpoints:
 * authentication, permission gates, club isolation (the club id
 * always comes from the verified principal, never the request) and
 * the read-only GET surface.
 */

const CLUB_A = "11111111-1111-4111-8111-111111111111";
const TARGET_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_TARGET = "33333333-3333-4333-8333-333333333333";
const SHORTLIST_ID = "44444444-4444-4444-8444-444444444444";

const READ_GRANTS = [
  "recruit.restricted.targets.read",
  "recruit.restricted.scouting-reports.read",
];
const POSITION_GRANT = "season.restricted.squad-plans.read";

function principal(overrides: Partial<AuthPrincipal> = {}): AuthPrincipal {
  return {
    userId: "user-1",
    clubId: CLUB_A,
    clubIds: [CLUB_A],
    roles: ["head_scout"],
    permissions: [...READ_GRANTS],
    ...overrides,
  };
}

/** Records every call so tests can assert club/caller propagation. */
class SpyService {
  calls: { method: string; clubId: string; args: unknown[] }[] = [];
  private record(method: string, clubId: string, args: unknown[]) {
    this.calls.push({ method, clubId, args });
    return { data: { method, clubId }, ok: true };
  }
  async listTargets(clubId: string) {
    return this.record("listTargets", clubId, []);
  }
  async getPlayerProfile(clubId: string, targetId: string, caller: unknown) {
    return this.record("getPlayerProfile", clubId, [targetId, caller]);
  }
  async listAssignments(clubId: string, query: unknown, caller: unknown) {
    return this.record("listAssignments", clubId, [query, caller]);
  }
  async getScoutingReports(clubId: string, targetId: unknown, caller: unknown) {
    return this.record("getScoutingReports", clubId, [targetId, caller]);
  }
  async comparePlayers(clubId: string, ids: unknown, caller: unknown) {
    return this.record("comparePlayers", clubId, [ids, caller]);
  }
  async getScoutShortlist(clubId: string, query: unknown) {
    return this.record("getScoutShortlist", clubId, [query]);
  }
  async getPositionalAnalysis(clubId: string, query: unknown) {
    return this.record("getPositionalAnalysis", clubId, [query]);
  }
  async getPipelineSummary(clubId: string) {
    return this.record("getPipelineSummary", clubId, []);
  }
  async getPlayerStatistics(clubId: string, targetId: string, caller: unknown) {
    return this.record("getPlayerStatistics", clubId, [targetId, caller]);
  }
  async getPlayerObservations(clubId: string, targetId: string, caller: unknown) {
    return this.record("getPlayerObservations", clubId, [targetId, caller]);
  }
  async getPlayerVideos(clubId: string, targetId: string, caller: unknown) {
    return this.record("getPlayerVideos", clubId, [targetId, caller]);
  }
}

function buildApp(opts: {
  principal?: AuthPrincipal | null;
  service?: SpyService;
}) {
  const service = opts.service ?? new SpyService();
  const app = express();
  // Production mounts express.json() globally before the routers.
  app.use(express.json());
  app.use(
    createRovoRouter({
      resolvePrincipal: async () =>
        opts.principal === undefined ? principal() : opts.principal,
      getService: async () => service as unknown as ScoutIntelligenceService,
    }),
  );
  return { app, service };
}

async function withServer(
  app: express.Express,
  run: (baseUrl: string) => Promise<void>,
) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const get = (base: string, path: string, token = "fit-token") =>
  fetch(`${base}${path}`, { headers: { authorization: `Bearer ${token}` } });

describe("rovo scout intelligence routes", () => {
  it("rejects missing and invalid tokens with 401", async () => {
    const { app } = buildApp({ principal: null });
    await withServer(app, async (base) => {
      const noAuth = await fetch(`${base}/rovo/pipeline-summary`);
      assert.equal(noAuth.status, 401);
      const bad = await get(base, "/rovo/pipeline-summary", "");
      assert.equal(bad.status, 401);
    });
  });

  it("rejects callers without the required read grants with 403", async () => {
    const { app, service } = buildApp({
      principal: principal({ permissions: ["recruit.shortlists.read"] }),
    });
    await withServer(app, async (base) => {
      const res = await get(base, "/rovo/scouting-targets");
      assert.equal(res.status, 403);
      const shortlist = await get(base, "/rovo/scouting-shortlist");
      assert.equal(shortlist.status, 403);
      const positional = await get(base, "/rovo/positional-analysis");
      assert.equal(positional.status, 403);
      // Comparison additionally requires shortlists.read, so a
      // targets+reports-only caller must still be refused here.
      const noShortlist = buildApp({ principal: principal() });
      await withServer(noShortlist.app, async (base2) => {
        const cmp = await get(
          base2,
          `/rovo/compare-players?targetIds=${TARGET_ID},${OTHER_TARGET}`,
        );
        assert.equal(cmp.status, 403);
      });
      // Positional analysis also requires the approved squad-plan
      // read grant, so recruitment reads alone are not enough.
      const noSquadPlans = buildApp({
        principal: principal({
          permissions: [...READ_GRANTS, "recruit.shortlists.read"],
        }),
      });
      await withServer(noSquadPlans.app, async (base3) => {
        const pos = await get(base3, "/rovo/positional-analysis");
        assert.equal(pos.status, 403);
      });
    });
    assert.equal(service.calls.length, 0);
  });

  it("serves all eight reads scoped to the principal's club", async () => {
    const { app, service } = buildApp({
      principal: principal({
        permissions: [
          ...READ_GRANTS,
          "recruit.shortlists.read",
          POSITION_GRANT,
        ],
      }),
    });
    await withServer(app, async (base) => {
      const cases: [string, string][] = [
        ["/rovo/scouting-targets?position=CM", "listTargets"],
        [`/rovo/player-profile?targetId=${TARGET_ID}`, "getPlayerProfile"],
        ["/rovo/assignments?status=assigned", "listAssignments"],
        [`/rovo/scouting-reports?targetId=${TARGET_ID}`, "getScoutingReports"],
        [
          `/rovo/compare-players?targetIds=${TARGET_ID},${OTHER_TARGET}`,
          "comparePlayers",
        ],
        [`/rovo/scouting-shortlist?search=summer`, "getScoutShortlist"],
        ["/rovo/positional-analysis?position=CB", "getPositionalAnalysis"],
        ["/rovo/pipeline-summary", "getPipelineSummary"],
      ];
      for (const [path, method] of cases) {
        const res = await get(base, path);
        assert.equal(res.status, 200, `${method} -> ${res.status}`);
        const body = (await res.json()) as {
          data?: { data?: { method?: string } };
        };
        assert.equal(body.data?.data?.method, method);
      }
      assert.equal(service.calls.length, 8);
      for (const call of service.calls) {
        assert.equal(call.clubId, CLUB_A);
      }
      // The verified caller's permissions reach the service so it
      // can scope report visibility.
      const profileCall = service.calls.find(
        (c) => c.method === "getPlayerProfile",
      )!;
      assert.deepEqual(profileCall.args[1], {
        userId: "user-1",
        permissions: [
          ...READ_GRANTS,
          "recruit.shortlists.read",
          POSITION_GRANT,
        ],
      });
      const shortlistCall = service.calls.find(
        (c) => c.method === "getScoutShortlist",
      )!;
      assert.deepEqual(shortlistCall.args[0], { search: "summer" });
    });
  });

  it("serves the v27 player reads with their dedicated grants", async () => {
    const { app, service } = buildApp({
      principal: principal({
        permissions: [
          ...READ_GRANTS,
          "recruit.external-players.read",
          "recruit.scout-observations.read",
          "recruit.scout-videos.read",
        ],
      }),
    });
    await withServer(app, async (base) => {
      const cases: [string, string][] = [
        [`/rovo/player-statistics?targetId=${TARGET_ID}`, "getPlayerStatistics"],
        [
          `/rovo/player-observations?targetId=${TARGET_ID}`,
          "getPlayerObservations",
        ],
        [`/rovo/player-videos?targetId=${TARGET_ID}`, "getPlayerVideos"],
      ];
      for (const [path, method] of cases) {
        const res = await get(base, path);
        assert.equal(res.status, 200, `${method} -> ${res.status}`);
        const body = (await res.json()) as {
          data?: { data?: { method?: string } };
        };
        assert.equal(body.data?.data?.method, method);
      }
      assert.equal(service.calls.length, 3);
      for (const call of service.calls) {
        assert.equal(call.clubId, CLUB_A);
        // The verified caller reaches the service for row scoping.
        assert.deepEqual(call.args[1], {
          userId: "user-1",
          permissions: [
            ...READ_GRANTS,
            "recruit.external-players.read",
            "recruit.scout-observations.read",
            "recruit.scout-videos.read",
          ],
        });
      }
    });
  });

  it("rejects v27 reads when the dedicated grant is missing", async () => {
    const { app, service } = buildApp({ principal: principal() });
    await withServer(app, async (base) => {
      for (const path of [
        `/rovo/player-statistics?targetId=${TARGET_ID}`,
        `/rovo/player-observations?targetId=${TARGET_ID}`,
        `/rovo/player-videos?targetId=${TARGET_ID}`,
      ]) {
        const res = await get(base, path);
        assert.equal(res.status, 403, path);
      }
    });
    assert.equal(service.calls.length, 0);
  });

  it("accepts POST with JSON-body inputs like Forge agent invocations", async () => {
    const { app, service } = buildApp({ principal: principal() });
    await withServer(app, async (base) => {
      const res = await fetch(`${base}/rovo/player-profile`, {
        method: "POST",
        headers: {
          authorization: "Bearer fit-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({ targetId: TARGET_ID }),
      });
      assert.equal(res.status, 200);
      const call = service.calls.find((c) => c.method === "getPlayerProfile")!;
      assert.equal(call.args[0], TARGET_ID);
    });
  });

  it("compare accepts repeated and comma-separated targetIds", async () => {
    const { app, service } = buildApp({
      principal: principal({
        permissions: [...READ_GRANTS, "recruit.shortlists.read"],
      }),
    });
    await withServer(app, async (base) => {
      const res = await get(
        base,
        `/rovo/compare-players?targetIds=${TARGET_ID}&targetIds=${OTHER_TARGET}`,
      );
      assert.equal(res.status, 200);
      const call = service.calls.find((c) => c.method === "comparePlayers")!;
      assert.deepEqual(call.args[0], [TARGET_ID, OTHER_TARGET]);
    });
  });
});
