import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";

import { StaffAssignmentService } from "../../services/staff-assignment.service.ts";
import { INJURY_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("StaffAssignmentService", () => {
  it("assigns and ends medical staff on an injury", async () => {
    const db = new FakeSqlClient();
    db.seed("injury_injuries", [
      {
        id: "inj-1", club_id: CLUB, player_id: "player-1",
        occurred_on: "2026-01-10", location: null, classification_ref: null,
        status: "rehabilitating",
        created_at: "2026-01-10T00:00:00.000Z",
        updated_at: "2026-01-10T00:00:00.000Z",
      },
    ]);
    const service = new StaffAssignmentService(db);

    const assignment = await service.create(CLUB, "user-1", {
      injuryId: "inj-1",
      staffId: "staff-9",
      responsibility: "physio",
    });
    assert.equal(assignment.status, "assigned");

    const ended = await service.update(CLUB, "user-1", assignment.id, {
      status: "ended",
    });
    assert.equal(ended.status, "ended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "injury.staff_assignment.ended"),
    );
  });
});
