import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DepartmentService } from "../../services/department.service.ts";
import { ObjectiveService } from "../../services/objective.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";

const CLUB = "club-1";
const ACTOR = "admin-1";

function setup() {
  const db = new FakeSqlClient();
  return {
    db,
    departments: new DepartmentService(db),
    service: new ObjectiveService(db),
  };
}

describe("ObjectiveService", () => {
  it("creates an objective and walks the status machine", async () => {
    const { db, departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });

    const objective = await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      title: "Reduce injuries by 20%",
      dueOn: "2026-12-31",
    });
    assert.equal(objective.status, "open");
    assert.equal(objective.dueOn, "2026-12-31");

    const progressed = await service.update(
      CLUB,
      ACTOR,
      objective.id,
      { status: "in_progress" },
    );
    assert.equal(progressed.status, "in_progress");
    assert.equal(
      db.outboxEvents().at(-1)!.event_type,
      "dept.objective.status_changed",
    );

    const achieved = await service.update(
      CLUB,
      ACTOR,
      objective.id,
      { status: "achieved" },
    );
    assert.equal(achieved.status, "achieved");
  });

  it("rejects invalid transitions and unknown statuses", async () => {
    const { departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });
    const objective = await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      title: "Audit kit inventory",
    });

    // open -> achieved is allowed, but achieved is terminal.
    await service.update(CLUB, ACTOR, objective.id, {
      status: "achieved",
    });
    await assert.rejects(
      service.update(CLUB, ACTOR, objective.id, {
        status: "open",
      }),
      (e: { code?: string }) =>
        e.code === "DEPT_OBJECTIVE_INVALID_TRANSITION",
    );

    const second = await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      title: "Second objective",
    });
    await assert.rejects(
      service.update(CLUB, ACTOR, second.id, {
        status: "bogus",
      }),
      (e: { status?: number }) => e.status === 400,
    );
  });

  it("rejects objectives for missing departments", async () => {
    const { service } = setup();
    await assert.rejects(
      service.create(CLUB, ACTOR, {
        departmentId: "missing",
        title: "Nowhere",
      }),
      (e: { status?: number }) => e.status === 404,
    );
  });
});
