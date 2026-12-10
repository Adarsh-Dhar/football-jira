import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DepartmentService } from "../../services/department.service.ts";
import { MemberService } from "../../services/member.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";

const CLUB = "club-1";
const ACTOR = "admin-1";

function setup() {
  const db = new FakeSqlClient();
  return {
    db,
    departments: new DepartmentService(db),
    service: new MemberService(db),
  };
}

describe("MemberService", () => {
  it("adds a member to an active department and emits an event", async () => {
    const { db, departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });

    const member = await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      personId: "person-1",
      roleTitle: "Head of Department",
    });

    assert.equal(member.departmentId, dept.id);
    assert.equal(member.status, "active");
    assert.equal(
      db.outboxEvents().at(-1)!.event_type,
      "dept.member.created",
    );
  });

  it("rejects duplicate active membership for the same person", async () => {
    const { departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });

    await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      personId: "person-1",
    });

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        departmentId: dept.id,
        personId: "person-1",
      }),
      (e: { code?: string }) =>
        e.code === "DEPT_MEMBER_ALREADY_EXISTS",
    );
  });

  it("rejects membership in an archived department", async () => {
    const { departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });
    await departments.update(CLUB, ACTOR, dept.id, {
      status: "archived",
    });

    await assert.rejects(
      service.create(CLUB, ACTOR, {
        departmentId: dept.id,
        personId: "person-1",
      }),
      (e: { code?: string }) =>
        e.code === "DEPT_MEMBER_DEPARTMENT_ARCHIVED",
    );
  });

  it("ends a membership once and freezes it afterwards", async () => {
    const { db, departments, service } = setup();
    const dept = await departments.create(CLUB, ACTOR, {
      name: "Medical",
      code: "MED",
    });
    const member = await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      personId: "person-1",
    });

    const ended = await service.update(CLUB, ACTOR, member.id, {
      status: "ended",
    });
    assert.equal(ended.status, "ended");
    assert.equal(
      db.outboxEvents().at(-1)!.event_type,
      "dept.member.ended",
    );

    // Re-adding the same person is allowed once the old
    // membership has ended.
    const readded = await service.create(CLUB, ACTOR, {
      departmentId: dept.id,
      personId: "person-1",
    });
    assert.equal(readded.status, "active");

    // Ended memberships are immutable.
    await assert.rejects(
      service.update(CLUB, ACTOR, member.id, {
        roleTitle: "New role",
      }),
      (e: { code?: string }) =>
        e.code === "DEPT_MEMBER_INVALID_STATUS",
    );

    // ended -> active is not a valid transition.
    await assert.rejects(
      service.update(CLUB, ACTOR, member.id, {
        status: "active",
      }),
      (e: { code?: string }) =>
        e.code === "DEPT_MEMBER_INVALID_STATUS",
    );
  });
});
