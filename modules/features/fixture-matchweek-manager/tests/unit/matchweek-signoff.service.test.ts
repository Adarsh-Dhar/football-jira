import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchweekSignoffService } from "../../services/matchweek-signoff.service.ts";
import { MatchweekService } from "../../services/matchweek.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const OPS_GRANT = "fixt.matchweek-signoffs.manage";
const MEDICAL_GRANT = "fixt.matchweek-signoffs.medical.manage";

async function seedMatchweek(db: FakeSqlClient) {
  const matchweeks = new MatchweekService(db);
  return matchweeks.create(CLUB, "user-1", {
    label: "Matchweek 5",
    startsOn: "2026-03-02",
    endsOn: "2026-03-08",
  });
}

describe("MatchweekSignoffService", () => {
  it("lists the fixed department set with stored rows merged", async () => {
    const db = new FakeSqlClient();
    const matchweek = await seedMatchweek(db);
    const service = new MatchweekSignoffService(db);

    await service.upsert(CLUB, "user-1", [OPS_GRANT], {
      matchweekId: matchweek.id,
      department: "medical",
      status: "signed",
    });

    const result = await service.list(CLUB, {
      matchweekId: matchweek.id,
    });
    assert.deepEqual(result.departments, [
      "medical",
      "tactical",
      "travel",
      "security",
      "operations",
    ]);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]!.department, "medical");
    assert.equal(result.items[0]!.status, "signed");
    assert.equal(result.items[0]!.decidedBy, "user-1");
    assert.ok(result.items[0]!.decidedAt);
  });

  it("upserts the same department row instead of duplicating", async () => {
    const db = new FakeSqlClient();
    const matchweek = await seedMatchweek(db);
    const service = new MatchweekSignoffService(db);

    await service.upsert(CLUB, "user-1", [OPS_GRANT], {
      matchweekId: matchweek.id,
      department: "travel",
      status: "signed",
    });
    const reopened = await service.upsert(CLUB, "user-2", [OPS_GRANT], {
      matchweekId: matchweek.id,
      department: "travel",
      status: "pending",
    });

    assert.equal(reopened.status, "pending");
    assert.equal(reopened.decidedBy, undefined);
    assert.equal(reopened.decidedAt, undefined);
    const result = await service.list(CLUB, {
      matchweekId: matchweek.id,
    });
    assert.equal(result.items.length, 1);
  });

  it("rejects unknown departments and statuses", async () => {
    const db = new FakeSqlClient();
    const matchweek = await seedMatchweek(db);
    const service = new MatchweekSignoffService(db);

    await assert.rejects(
      () =>
        service.upsert(CLUB, "user-1", [OPS_GRANT], {
          matchweekId: matchweek.id,
          department: "marketing",
          status: "signed",
        }),
      HttpError,
    );
    await assert.rejects(
      () =>
        service.upsert(CLUB, "user-1", [OPS_GRANT], {
          matchweekId: matchweek.id,
          department: "medical",
          status: "maybe",
        }),
      HttpError,
    );
  });

  it("scopes department grants to their own department", async () => {
    const db = new FakeSqlClient();
    const matchweek = await seedMatchweek(db);
    const service = new MatchweekSignoffService(db);

    // A medical grant may sign medical...
    const signed = await service.upsert(
      CLUB,
      "medic-1",
      [MEDICAL_GRANT],
      {
        matchweekId: matchweek.id,
        department: "medical",
        status: "signed",
      },
    );
    assert.equal(signed.status, "signed");

    // ...but not operations.
    await assert.rejects(
      () =>
        service.upsert(CLUB, "medic-1", [MEDICAL_GRANT], {
          matchweekId: matchweek.id,
          department: "operations",
          status: "signed",
        }),
      (error: unknown) =>
        error instanceof HttpError && error.status === 403,
    );
  });

  it("404s for unknown matchweeks", async () => {
    const db = new FakeSqlClient();
    const service = new MatchweekSignoffService(db);

    await assert.rejects(
      () =>
        service.upsert(CLUB, "user-1", [OPS_GRANT], {
          matchweekId: "00000000-0000-0000-0000-000000000000",
          department: "medical",
          status: "signed",
        }),
      HttpError,
    );
  });
});
