import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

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
import { drainForeignOutboxes } from "../../events/foreign-outbox.ts";
import { applySeeds } from "../../database/seeds/index.ts";
import { seed as fixtureImpactRules } from "../../database/seeds/fixture-impact-rules.seed.ts";
import { createFixtureEvent } from "../../../fixture-matchweek-manager/events/fixtures.events.ts";

/**
 * End-to-end fixture-change pipeline: a real fixt_event_outbox row
 * (the shape FixtureService.update writes) is drained by the
 * change-impact-engine foreign-outbox consumer and must produce a
 * change event with structured details, one assessment, five
 * affected departments and five department-owned action plans with
 * kickoff-relative deadlines. A second drain must not duplicate
 * anything, and a postponement without a replacement date parks its
 * plans in "waiting" instead of inventing deadlines.
 *
 * Skips unless TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("fixture-change pipeline (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const fixtureId = randomUUID();
  const postponedFixtureId = randomUUID();
  const newKickoff = new Date(Date.now() + 10 * 86_400_000).toISOString();

  function fixturePayload(id: string, opponent: string) {
    return {
      id,
      opponent,
      kickoffAt: newKickoff,
      status: "scheduled",
      venue: "Home Park",
      homeAway: "home",
      competitionName: "Premier Division",
    };
  }

  async function insertOutboxEvent(
    eventName: "rescheduled" | "postponed",
    aggregateId: string,
    payload: unknown,
  ) {
    const event = createFixtureEvent(
      eventName,
      payload,
      {
        clubId: CLUB_A,
        aggregateType: "fixture",
        aggregateId,
        correlationId: randomUUID(),
      },
    );
    await t.owner.query(
      `INSERT INTO fixt_event_outbox (club_id, event_type, payload)
       VALUES ($1, $2, $3::jsonb)`,
      [CLUB_A, event.eventName, JSON.stringify(event)],
    );
  }

  async function drain() {
    return runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return drainForeignOutboxes(db);
    });
  }

  before(async () => {
    t = await createTestDatabase("fixture-change-pipeline");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });

    // Fixture impact rules are reference data; seeds run on the
    // owner connection exactly like `db/migrate.ts seed`.
    await applySeeds(
      t.owner as never,
      { clubId: CLUB_A, environment: "test" },
      [fixtureImpactRules],
    );

    await insertOutboxEvent("rescheduled", fixtureId, {
      fixture: fixturePayload(fixtureId, "Riverside"),
      previousKickoff: "2026-01-10T15:00:00.000Z",
      newKickoff,
    });
    await insertOutboxEvent("postponed", postponedFixtureId, {
      ...fixturePayload(postponedFixtureId, "Northbridge"),
      status: "postponed",
    });
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("drains the fixture outbox into a full impact assessment", async () => {
    const first = await drain();
    assert.ok(first.processed >= 2, `expected >=2 events, got ${first.processed}`);
    assert.equal(first.failed, 0);

    const events = await t.owner.query<{
      id: string;
      change_type: string;
      source_entity_id: string | null;
      details: Record<string, unknown>;
    }>(
      `SELECT id, change_type, source_entity_id, details
       FROM impact_change_events WHERE club_id = $1 ORDER BY created_at`,
      [CLUB_A],
    );
    const rescheduled = events.rows.find(
      (row) => row.source_entity_id === fixtureId,
    );
    assert.ok(rescheduled, "change event for the rescheduled fixture");
    assert.equal(rescheduled.change_type, "fixture.rescheduled");
    assert.equal(rescheduled.details?.newKickoff, newKickoff);
    assert.equal(rescheduled.details?.previousKickoff, "2026-01-10T15:00:00.000Z");
    assert.equal(
      (rescheduled.details?.fixture as Record<string, unknown>)?.opponent,
      "Riverside",
    );

    const postponed = events.rows.find(
      (row) => row.source_entity_id === postponedFixtureId,
    );
    assert.ok(postponed, "change event for the postponed fixture");
    assert.equal(postponed.change_type, "fixture.postponed");

    const assessments = await t.owner.query<{ id: string }>(
      `SELECT id FROM impact_impact_assessments
       WHERE club_id = $1 AND change_event_id = $2`,
      [CLUB_A, rescheduled.id],
    );
    assert.equal(assessments.rows.length, 1);
    const assessmentId = assessments.rows[0].id;

    const modules = await t.owner.query<{ module_key: string }>(
      `SELECT module_key FROM impact_affected_modules
       WHERE club_id = $1 AND assessment_id = $2`,
      [CLUB_A, assessmentId],
    );
    assert.equal(modules.rows.length, 5);

    const plans = await t.owner.query<{
      title: string;
      department_key: string | null;
      due_on: string | null;
      status: string;
    }>(
      `SELECT title, department_key, due_on::text, status
       FROM impact_action_plans
       WHERE club_id = $1 AND assessment_id = $2`,
      [CLUB_A, assessmentId],
    );
    assert.equal(plans.rows.length, 5);
    const departments = new Set(plans.rows.map((row) => row.department_key));
    for (const expected of [
      "travel",
      "facilities",
      "kit-equipment",
      "match-administration",
      "communications",
    ]) {
      assert.ok(departments.has(expected), `missing department ${expected}`);
    }
    // Deadlines are anchored to the NEW kickoff, not to receipt time.
    for (const plan of plans.rows) {
      assert.ok(plan.due_on, `${plan.title} has no deadline`);
      assert.notEqual(plan.status, "waiting");
    }
  });

  it("parks postponement action plans as waiting without a new date", async () => {
    const postponedEvent = (
      await t.owner.query<{ id: string }>(
        `SELECT id FROM impact_change_events
         WHERE club_id = $1 AND source_entity_id = $2`,
        [CLUB_A, postponedFixtureId],
      )
    ).rows[0];
    const assessment = (
      await t.owner.query<{ id: string }>(
        `SELECT id FROM impact_impact_assessments
         WHERE club_id = $1 AND change_event_id = $2`,
        [CLUB_A, postponedEvent.id],
      )
    ).rows[0];
    const plans = await t.owner.query<{ status: string; due_on: string | null }>(
      `SELECT status, due_on::text FROM impact_action_plans
       WHERE club_id = $1 AND assessment_id = $2`,
      [CLUB_A, assessment.id],
    );
    assert.equal(plans.rows.length, 5);
    for (const plan of plans.rows) {
      assert.equal(plan.status, "waiting");
      assert.equal(plan.due_on, null);
    }
  });

  it("a second drain does not duplicate events or artefacts", async () => {
    const second = await drain();
    assert.equal(second.processed, 0);

    const counts = await t.owner.query<{ events: string; plans: string }>(
      `SELECT
         (SELECT count(*) FROM impact_change_events WHERE club_id = $1) AS events,
         (SELECT count(*) FROM impact_action_plans ap
            JOIN impact_impact_assessments a
              ON a.id = ap.assessment_id AND a.club_id = ap.club_id
           WHERE ap.club_id = $1) AS plans`,
      [CLUB_A],
    );
    assert.equal(counts.rows[0].events, "2");
    assert.equal(counts.rows[0].plans, "10");
  });

  it("supersedes waiting plans when the postponed fixture is rescheduled", async () => {
    // A replacement date arrives for the SAME fixture: the engine
    // must cancel the stale "waiting" plans from the postponement
    // instead of leaving duplicate unresolved work in the queue.
    const replacementKickoff = new Date(
      Date.now() + 14 * 86_400_000,
    ).toISOString();
    await insertOutboxEvent("rescheduled", postponedFixtureId, {
      fixture: {
        ...fixturePayload(postponedFixtureId, "Northbridge"),
        kickoffAt: replacementKickoff,
        status: "scheduled",
      },
      previousKickoff: null,
      newKickoff: replacementKickoff,
    });

    const drained = await drain();
    assert.ok(drained.processed >= 1);
    assert.equal(drained.failed, 0);

    const events = await t.owner.query<{ id: string }>(
      `SELECT id FROM impact_change_events
       WHERE club_id = $1 AND source_entity_id = $2
       ORDER BY created_at`,
      [CLUB_A, postponedFixtureId],
    );
    assert.equal(events.rows.length, 2);
    const [postponedEvent, rescheduledEvent] = events.rows;

    const oldAssessment = (
      await t.owner.query<{ id: string }>(
        `SELECT id FROM impact_impact_assessments
         WHERE club_id = $1 AND change_event_id = $2`,
        [CLUB_A, postponedEvent.id],
      )
    ).rows[0];
    const oldPlans = await t.owner.query<{ status: string }>(
      `SELECT status FROM impact_action_plans
       WHERE club_id = $1 AND assessment_id = $2`,
      [CLUB_A, oldAssessment.id],
    );
    assert.equal(oldPlans.rows.length, 5);
    for (const plan of oldPlans.rows) {
      assert.equal(plan.status, "cancelled");
    }

    const newAssessment = (
      await t.owner.query<{ id: string }>(
        `SELECT id FROM impact_impact_assessments
         WHERE club_id = $1 AND change_event_id = $2`,
        [CLUB_A, rescheduledEvent.id],
      )
    ).rows[0];
    assert.ok(newAssessment, "reschedule produced a new assessment");
    const newPlans = await t.owner.query<{
      status: string;
      due_on: string | null;
    }>(
      `SELECT status, due_on::text FROM impact_action_plans
       WHERE club_id = $1 AND assessment_id = $2`,
      [CLUB_A, newAssessment.id],
    );
    assert.equal(newPlans.rows.length, 5);
    for (const plan of newPlans.rows) {
      assert.notEqual(plan.status, "waiting");
      assert.notEqual(plan.status, "cancelled");
      assert.ok(plan.due_on, "new plan has a kickoff-relative deadline");
    }
  });
});
