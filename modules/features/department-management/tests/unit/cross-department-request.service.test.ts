import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DepartmentService } from "../../services/department.service.ts";
import { CrossDepartmentRequestService } from "../../services/cross-department-request.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";

const CLUB = "club-1";
const ACTOR = "admin-1";

function setup() {
  const db = new FakeSqlClient();
  return {
    db,
    departments: new DepartmentService(db),
    service: new CrossDepartmentRequestService(db),
  };
}

describe("CrossDepartmentRequestService", () => {
  it("creates a request between two active departments", async () => {
    const { db, departments, service } = setup();
    const from = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });
    const to = await departments.create(CLUB, ACTOR, {
      name: "Kit",
      code: "KIT",
    });

    const request = await service.create(CLUB, ACTOR, {
      fromDepartmentId: from.id,
      toDepartmentId: to.id,
      title: "Share injury data",
    });

    assert.equal(request.status, "open");
    assert.equal(
      db.outboxEvents().at(-1)!.event_type,
      "dept.cross_department_request.created",
    );
  });

  it("rejects same-department and unavailable departments", async () => {
    const { departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        fromDepartmentId: dept.id,
        toDepartmentId: dept.id,
        title: "Self handover",
      }),
      (e: { code?: string }) =>
        e.code ===
        "DEPT_CROSS_DEPARTMENT_REQUEST_SAME_DEPARTMENT",
    );

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        fromDepartmentId: dept.id,
        toDepartmentId: "missing",
        title: "Ghost handover",
      }),
      (e: { code?: string }) =>
        e.code ===
        "DEPT_CROSS_DEPARTMENT_REQUEST_DEPARTMENT_UNAVAILABLE",
    );
  });

  it("walks open -> accepted -> completed and blocks shortcuts", async () => {
    const { departments, service } = setup();
    const from = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });
    const to = await departments.create(CLUB, ACTOR, {
      name: "Kit",
      code: "KIT",
    });
    const request = await service.create(CLUB, ACTOR, {
      fromDepartmentId: from.id,
      toDepartmentId: to.id,
      title: "Share injury data",
    });

    // open -> completed is not allowed.
    await assert.rejects(
      service.update(CLUB, ACTOR, request.id, {
        status: "completed",
      }),
      (e: { code?: string }) =>
        e.code ===
        "DEPT_CROSS_DEPARTMENT_REQUEST_INVALID_TRANSITION",
    );

    await service.update(CLUB, ACTOR, request.id, {
      status: "accepted",
    });

    // Departments are fixed once accepted.
    const other = await departments.create(CLUB, ACTOR, {
      name: "Travel",
      code: "TRV",
    });
    await assert.rejects(
      service.update(CLUB, ACTOR, request.id, {
        toDepartmentId: other.id,
      }),
      (e: { code?: string }) =>
        e.code ===
        "DEPT_CROSS_DEPARTMENT_REQUEST_INVALID_TRANSITION",
    );

    const done = await service.update(CLUB, ACTOR, request.id, {
      status: "completed",
    });
    assert.equal(done.status, "completed");
  });
});
