import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  SKIP_REASON,
  createTestDatabase,
  ensureSquadPlayer,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { GpsImportService } from "../../services/gps-import.service.ts";
import type { MetricRowInput } from "../../services/gps-import.service.ts";

/**
 * GPS import workflow against real Postgres: commit a validated
 * batch of metric observations for mapped athletes, then re-import
 * the same batch and verify every row is detected as a duplicate
 * and skipped rather than double-counted.
 */
describe("GPS import + duplicate detection (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const P1 = "44444444-0000-4000-8000-0000000000a1";
  const P2 = "44444444-0000-4000-8000-0000000000a2";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  const ROWS: MetricRowInput[] = [
    {
      externalAthleteId: "ext-p1",
      externalSessionId: "sess-1",
      sessionDate: "2026-08-15",
      metricKey: "total_distance",
      metricValue: 8420,
      metricUnit: "m",
    },
    {
      externalAthleteId: "ext-p2",
      externalSessionId: "sess-1",
      sessionDate: "2026-08-15",
      metricKey: "total_distance",
      metricValue: 7910,
      metricUnit: "m",
    },
    {
      externalAthleteId: "ext-p1",
      externalSessionId: "sess-1",
      sessionDate: "2026-08-15",
      metricKey: "high_speed_distance",
      metricValue: 640,
      metricUnit: "m",
    },
  ];

  const MAPPINGS = { "ext-p1": P1, "ext-p2": P2 };

  before(async () => {
    t = await createTestDatabase("perf-gps-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(t, CLUB_A, P1);
    await ensureSquadPlayer(t, CLUB_A, P2);
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(fn: (svc: GpsImportService) => Promise<T>) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn(new GpsImportService(db));
    });

  it("reports unmapped athletes before commit", async () => {
    const report = await withClub((svc) =>
      svc.validateImport(CLUB_A, {
        source: "gps-watch",
        rows: [
          { ...ROWS[0]!, externalAthleteId: "ext-unknown" },
          ROWS[0]!,
        ],
      }),
    );
    // Nothing is mapped yet at this point, so both external ids
    // report as unmapped and no row is importable.
    assert.ok(report.unmappedAthletes.includes("ext-unknown"));
    assert.equal(report.importableRows, 0);
  });

  it("commits mapped rows and persists athlete mappings", async () => {
    const result = await withClub((svc) =>
      svc.commitImport(CLUB_A, ACTOR, {
        source: "gps-watch",
        filename: "session-1.csv",
        rows: ROWS,
        mappings: MAPPINGS,
      }),
    );

    assert.equal(result.imported, 3);
    assert.equal(result.skipped, 0);
    assert.equal(result.errors.length, 0);
    assert.equal(result.import.status, "processed");

    const observations = await t.owner.query(
      `SELECT COUNT(*)::text AS n FROM perf_metric_observations
       WHERE club_id = $1`,
      [CLUB_A],
    );
    assert.equal(observations.rows[0].n, "3");

    const mappings = await t.owner.query(
      `SELECT external_athlete_id, player_id FROM perf_athlete_mappings
       WHERE club_id = $1 ORDER BY external_athlete_id`,
      [CLUB_A],
    );
    assert.equal(mappings.rows.length, 2);
    assert.equal(mappings.rows[0].player_id, P1);
  });

  it("detects every re-imported row as a duplicate", async () => {
    const result = await withClub((svc) =>
      svc.commitImport(CLUB_A, ACTOR, {
        source: "gps-watch",
        filename: "session-1-reimport.csv",
        rows: ROWS,
        // Mappings are already persisted from the first commit.
      }),
    );

    assert.equal(result.imported, 0);
    assert.equal(result.skipped, 3);
    assert.equal(result.errors.length, 3);
    assert.ok(
      result.errors.every((e) => /already imported/i.test(e.reason)),
    );

    const observations = await t.owner.query(
      `SELECT COUNT(*)::text AS n FROM perf_metric_observations
       WHERE club_id = $1`,
      [CLUB_A],
    );
    assert.equal(observations.rows[0].n, "3");
  });

  it("rejects mappings to players outside the club's squad", async () => {
    const result = await withClub((svc) =>
      svc.commitImport(CLUB_A, ACTOR, {
        source: "gps-watch",
        rows: [
          {
            externalAthleteId: "ext-p1",
            sessionDate: "2026-08-16",
            metricKey: "total_distance",
            metricValue: 100,
          },
        ],
        mappings: { "ext-p1": "99999999-0000-4000-8000-000000000099" },
      }),
    );
    assert.equal(result.imported, 0);
    assert.ok(
      result.errors.some((e) => /not in this club's squad/i.test(e.reason)),
    );
  });
});
