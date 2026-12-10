import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DepartmentService } from "../../services/department.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";

const CLUB = "club-1";
const OTHER_CLUB = "club-2";
const ACTOR = "admin-1";

function deptRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "dept-x",
    club_id: CLUB,
    name: "Department",
    code: "DEPT",
    head_id: null,
    parent_id: null,
    status: "active",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function setup() {
  const db = new FakeSqlClient();
  return { db, service: new DepartmentService(db) };
}

describe("DepartmentService", () => {
  it("creates a department and emits an outbox event", async () => {
    const { db, service } = setup();
    const dept = await service.create(CLUB, ACTOR, {
      name: "Medical",
      code: "med",
    });

    assert.equal(dept.name, "Medical");
    assert.equal(dept.code, "MED");
    assert.equal(dept.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "dept.department.created");
  });

  it("rejects a duplicate department code within the club", async () => {
    const { db, service } = setup();
    db.seed("dept_departments", [deptRow({ code: "MED" })]);

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        name: "Medical Two",
        code: "med",
      }),
      (e: { status?: number }) => e.status === 400,
    );

    // Same code in another club is fine.
    const other = await service.create(OTHER_CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });
    assert.equal(other.clubId, OTHER_CLUB);
  });

  it("enforces parent existence and rejects self-parenting", async () => {
    const { db, service } = setup();
    const parent = await service.create(CLUB, ACTOR, {
      name: "Operations",
      code: "OPS",
    });

    const child = await service.create(CLUB, ACTOR, {
      name: "Matchday",
      code: "MD",
      parentId: parent.id,
    });
    assert.equal(child.parentId, parent.id);

    await assert.rejects(
      service.update(CLUB, ACTOR, child.id, {
        parentId: child.id,
      }),
      (e: { status?: number }) => e.status === 400,
    );

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        name: "Orphan",
        code: "ORP",
        parentId: "missing-dept",
      }),
      (e: { status?: number }) => e.status === 404,
    );
  });

  it("blocks archiving a department with active children", async () => {
    const { db, service } = setup();
    const parent = await service.create(CLUB, ACTOR, {
      name: "Operations",
      code: "OPS",
    });
    await service.create(CLUB, ACTOR, {
      name: "Matchday",
      code: "MD",
      parentId: parent.id,
    });

    await assert.rejects(
      service.update(CLUB, ACTOR, parent.id, {
        status: "archived",
      }),
      (e: { code?: string }) =>
        e.code === "DEPT_DEPARTMENT_HAS_ACTIVE_CHILDREN",
    );
  });

  it("enforces the active <-> archived status machine", async () => {
    const { service } = setup();
    const dept = await service.create(CLUB, ACTOR, {
      name: "Kit",
      code: "KIT",
    });

    const archived = await service.update(CLUB, ACTOR, dept.id, {
      status: "archived",
    });
    assert.equal(archived.status, "archived");

    const restored = await service.update(CLUB, ACTOR, dept.id, {
      status: "active",
    });
    assert.equal(restored.status, "active");
  });

  it("scopes reads to the club", async () => {
    const { db, service } = setup();
    const dept = await service.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });

    await assert.rejects(
      service.get(OTHER_CLUB, dept.id),
      (e: { status?: number }) => e.status === 404,
    );

    assert.equal(db.tables.dept_departments.length, 1);
    assert.equal(db.tables.dept_departments[0]!.club_id, CLUB);
  });
});
