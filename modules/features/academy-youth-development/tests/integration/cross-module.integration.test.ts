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
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

import { applySeeds } from "../../database/index.ts";
import { PlayerService } from "../../services/player.service.ts";
import { PathwayService } from "../../services/pathway.service.ts";
import { createAcademyEventRuntime } from "../../events/outbox-runtime.ts";
import type { SqlClient } from "../../database/database.types.ts";

const ACTOR = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

describe("Cross-module promotion flow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("academy-xmodule");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("delivers academy.player.promoted to contract, squad and medical consumers idempotently", async () => {
    await as(CLUB_A, async () => {
      const db = (await app.factory()) as SqlClient;
      await applySeeds(t.owner, {
        environment: "test",
        clubId: CLUB_A,
      });

      // A first-team squad for the squad consumer to join.
      await db.query(
        `INSERT INTO squad_squads (club_id, name, season, squad_type)
         VALUES ($1, 'First Team', '2026-2027', 'first_team')`,
        [CLUB_A],
      );

      const players = new PlayerService(db);
      const player = await players.create(CLUB_A, ACTOR, {
        firstName: "Promoted",
        lastName: "Kid",
        dateOfBirth: "2009-04-01",
      });

      const pathways = new PathwayService(db);
      const pathway = await pathways.create(CLUB_A, ACTOR, {
        name: "Academy to First Team",
      });
      const withStage = await pathways.createStage(
        CLUB_A,
        ACTOR,
        pathway.id,
        { name: "First Team", order: 1 },
      );
      const stageId = withStage.stages[0]!.id;
      const transition = await pathways.requestTransition(
        CLUB_A,
        ACTOR,
        { playerId: player.id, toStageId: stageId },
      );
      await pathways.approveTransition(
        CLUB_A,
        ACTOR,
        transition.id,
        { decision: "approved" },
      );

      const { relay } = createAcademyEventRuntime(db);
      const first = await relay.runOnce(100);
      assert.ok(first.processed >= 1, "expected events dispatched");
      assert.equal(first.failed, 0);

      const count = async (sql: string, params: unknown[] = []) =>
        Number(
          (await db.query<{ count: string }>(sql, params)).rows[0]
            ?.count ?? 0,
        );

      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM ctr_contracts
           WHERE club_id = $1 AND player_id = $2 AND status = 'draft'`,
          [CLUB_A, player.id],
        ),
        1,
      );
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM ctr_registrations
           WHERE club_id = $1 AND player_id = $2`,
          [CLUB_A, player.id],
        ),
        1,
      );
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM squad_memberships
           WHERE club_id = $1 AND player_id = $2`,
          [CLUB_A, player.id],
        ),
        1,
      );
      // kit, travel, PR, coaching introductions
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM squad_onboarding_tasks
           WHERE club_id = $1 AND player_id = $2`,
          [CLUB_A, player.id],
        ),
        4,
      );
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM medp_clearance_requests
           WHERE club_id = $1 AND subject_id = $2
             AND request_type = 'promotion_medical'`,
          [CLUB_A, player.id],
        ),
        1,
      );
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM processed_events
           WHERE event_id IN (
             SELECT payload->>'eventId' FROM event_outbox
             WHERE event_name = 'academy.player.promoted')`,
        ),
        3,
      );

      // Redelivery is a no-op: consumers dedupe by event id.
      await db.query(
        `UPDATE event_outbox SET status = 'pending',
           next_attempt_at = now() - interval '1 minute'
         WHERE event_name = 'academy.player.promoted'`,
      );
      await relay.runOnce(100);
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM squad_memberships
           WHERE club_id = $1 AND player_id = $2`,
          [CLUB_A, player.id],
        ),
        1,
      );
      assert.equal(
        await count(
          `SELECT COUNT(*)::text AS count FROM squad_onboarding_tasks
           WHERE club_id = $1 AND player_id = $2`,
          [CLUB_A, player.id],
        ),
        4,
      );
    });
  });

  it("consumes reverse-direction status events from first-team modules", async () => {
    await as(CLUB_A, async () => {
      const db = (await app.factory()) as SqlClient;

      const players = new PlayerService(db);
      const player = await players.create(CLUB_A, ACTOR, {
        firstName: "Returning",
        lastName: "Academy",
        dateOfBirth: "2009-04-01",
      });

      // Simulate squad module emitting loan_started into the
      // shared delivery path.
      await db.query(
        `INSERT INTO event_outbox
           (club_id, event_name, aggregate_type, aggregate_id, payload)
         VALUES ($1, 'squad.player.loan_started', 'player', $2,
                 $3::jsonb)`,
        [
          CLUB_A,
          player.id,
          JSON.stringify({
            eventId: "loan-evt-1",
            eventName: "squad.player.loan_started",
            clubId: CLUB_A,
            aggregateType: "player",
            aggregateId: player.id,
            occurredAt: new Date().toISOString(),
            payload: { playerId: player.id },
          }),
        ],
      );

      const { relay } = createAcademyEventRuntime(db);
      await relay.runOnce(100);

      const status = await db.query<{ status: string }>(
        `SELECT status FROM academy_players
         WHERE club_id = $1 AND id = $2`,
        [CLUB_A, player.id],
      );
      assert.equal(status.rows[0]?.status, "inactive");

      // Duplicate delivery does not re-apply or error.
      await db.query(
        `UPDATE event_outbox SET status = 'pending',
           next_attempt_at = now() - interval '1 minute'
         WHERE event_name = 'squad.player.loan_started'`,
      );
      await relay.runOnce(100);
      const auditCount = await db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM audit_logs
         WHERE club_id = $1 AND resource_id = $2
           AND action = 'external_status_received'`,
        [CLUB_A, player.id],
      );
      assert.equal(Number(auditCount.rows[0]?.count), 1);
    });
  });
});
