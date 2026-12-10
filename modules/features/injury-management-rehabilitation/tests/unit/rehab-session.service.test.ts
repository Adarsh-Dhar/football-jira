import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { RehabSessionService } from "../../services/rehab-session.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("RehabSessionService", () => {
  it("schedules and marks attendance on a rehab plan session", async () => {
    const db = new FakeSqlClient();
    db.seed("injury_rehab_plans", [
      {
        id: "plan-1", club_id: CLUB, injury_id: "inj-1", title: "ACL rehab",
        owner_id: null, status: "active",
        created_at: "2026-01-10T00:00:00.000Z",
        updated_at: "2026-01-10T00:00:00.000Z",
      },
    ]);
    const service = new RehabSessionService(db);

    const session = await service.create(CLUB, "user-1", {
      rehabPlanId: "plan-1",
      scheduledAt: "2026-02-05T09:00:00Z",
    });
    assert.equal(session.status, "scheduled");

    const attended = await service.update(CLUB, "user-1", session.id, {
      status: "attended",
    });
    assert.equal(attended.status, "attended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.rehab_session.attended"),
    );
  });

  it("rejects sessions for unknown rehab plans", async () => {
    const db = new FakeSqlClient();
    const service = new RehabSessionService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          rehabPlanId: "missing",
          scheduledAt: "2026-02-05T09:00:00Z",
        }),
            (error: unknown) =>
        error instanceof HttpError &&
        error.code === INJURY_ERROR_CODES.REHAB_SESSION_PLAN_NOT_FOUND,

    );
  });
});
