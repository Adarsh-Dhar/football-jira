import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ScoutsService } from "../../services/scouts.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedStaff(db: FakeSqlClient, id = "staff-1") {
  db.seed("hr_staff", [
    { id, club_id: CLUB, full_name: "Ava Scout", status: "active" },
  ]);
}

describe("ScoutsService", () => {
  it("links a staff record to a user and resolves me", async () => {
    const db = new FakeSqlClient();
    seedStaff(db);
    const service = new ScoutsService(db);

    const linked = await service.link(CLUB, "staff-1", "user-9");
    assert.equal(linked.staffId, "staff-1");
    assert.equal(linked.userId, "user-9");

    const me = await service.me(CLUB, "user-9");
    assert.equal(me?.staffId, "staff-1");
    assert.equal(me?.userId, "user-9");
  });

  it("linkSelf uses the authenticated user, not a client value", async () => {
    const db = new FakeSqlClient();
    seedStaff(db);
    const service = new ScoutsService(db);

    const linked = await service.linkSelf(CLUB, "user-9", "staff-1");
    assert.equal(linked.userId, "user-9");
  });

  it("rejects linking a staff member from another club", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutsService(db);

    await assert.rejects(
      () => service.link(CLUB, "staff-missing", "user-9"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("rejects double-linking a user to a different staff member", async () => {
    const db = new FakeSqlClient();
    seedStaff(db, "staff-1");
    seedStaff(db, "staff-2");
    const service = new ScoutsService(db);

    await service.link(CLUB, "staff-1", "user-9");
    await assert.rejects(
      () => service.link(CLUB, "staff-2", "user-9"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("is idempotent when linking the same pair twice", async () => {
    const db = new FakeSqlClient();
    seedStaff(db);
    const service = new ScoutsService(db);

    await service.link(CLUB, "staff-1", "user-9");
    const again = await service.link(CLUB, "staff-1", "user-9");
    assert.equal(again.staffId, "staff-1");
    assert.equal(db.tables.recruit_scout_accounts.length, 1);
  });
});

describe("ScoutsService members", () => {
  it("lists active club members and flags linked ones", async () => {
    const db = new FakeSqlClient();
    seedStaff(db);
    const service = new ScoutsService(db);
    await service.link(CLUB, "staff-1", "user-9");
    const originalQuery = db.query.bind(db);
    db.query = (async (text: string, params: unknown[] = []) => {
      if (text.includes("platform_forge_user_access")) {
        return {
          rows: [
            { user_id: "user-9", atlassian_account_id: "acc-9", roles: ["staff"] },
            { user_id: "user-10", atlassian_account_id: null, roles: [] },
          ],
          rowCount: 2,
        };
      }
      return originalQuery(text, params);
    }) as typeof db.query;

    const members = await service.listMembers(CLUB);
    assert.equal(members.length, 2);
    assert.equal(members.find((m) => m.userId === "user-9")?.linked, true);
    assert.equal(members.find((m) => m.userId === "user-10")?.linked, false);
  });
});
