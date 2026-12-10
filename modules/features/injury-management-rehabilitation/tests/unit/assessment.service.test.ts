import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { AssessmentService } from "../../services/assessment.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seed(db: FakeSqlClient) {
  db.seed("injury_injuries", [
    {
      id: "inj-1", club_id: CLUB, player_id: "player-1",
      occurred_on: "2026-01-10", location: null, classification_ref: null,
      status: "assessing",
      created_at: "2026-01-10T00:00:00.000Z",
      updated_at: "2026-01-10T00:00:00.000Z",
    },
  ]);
}

describe("AssessmentService", () => {
  it("creates a scheduled assessment for a known injury", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new AssessmentService(db);

    const assessment = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      scheduledAt: "2026-02-03T10:00:00Z",
    });

    assert.equal(assessment.status, "scheduled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.assessment.created"),
    );
  });

  it("rejects assessments for unknown injuries", async () => {
    const db = new FakeSqlClient();
    const service = new AssessmentService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          injuryId: "missing",
          scheduledAt: "2026-02-03T10:00:00Z",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.ASSESSMENT_INJURY_NOT_FOUND,

    );
  });

  it("completes a scheduled assessment", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new AssessmentService(db);
    const created = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      scheduledAt: "2026-02-03T10:00:00Z",
    });

    const done = await service.update(CLUB, "user-1", created.id, {
      status: "completed",
    });
    assert.equal(done.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.assessment.completed"),
    );

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, { status: "scheduled" }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.ASSESSMENT_INVALID_TRANSITION,

    );
  });
});
