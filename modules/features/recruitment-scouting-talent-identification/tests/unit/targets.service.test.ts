import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { TargetsService } from "../../services/targets.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";
import {
  createSchema,
  listQuerySchema,
  updateSchema,
} from "../../schemas/targets.schemas.ts";

const CLUB = "club-1";

function seedTargets(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "targets-1",
    club_id: CLUB,
    title: null,
    position: null,
    current_club: null,
    provider_ref: null,
    status: "discovered",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_targets", [row]);
  return row;
}

describe("TargetsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new TargetsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "discovered");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.targets.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedTargets(db);
    const service = new TargetsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "rejected" });
    const service = new TargetsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "targets-1", {
          status: "discovered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.TARGETS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "discovered" });
    const service = new TargetsService(db);

    const record = await service.update(CLUB, "user-1", "targets-1", {
      status: "monitoring",
    });

    assert.equal(record.status, "monitoring");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.targets.monitoring"),
    );
  });
});

describe("TargetsService.linkPlayer", () => {
  const PLAYER = "player-1";

  function seedSignedTarget(db: FakeSqlClient) {
    return seedTargets(db, { status: "signed" });
  }

  function seedPlayer(db: FakeSqlClient, overrides = {}) {
    db.seed("squad_players", [
      { id: PLAYER, club_id: CLUB, status: "active", ...overrides },
    ]);
  }

  it("links a signed target to a squad player in the same club", async () => {
    const db = new FakeSqlClient();
    seedSignedTarget(db);
    seedPlayer(db);
    const service = new TargetsService(db);

    const record = await service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER);

    assert.equal(record.squadPlayerId, PLAYER);
    assert.equal(db.tables.recruit_targets[0]!.squad_player_id, PLAYER);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.targets.updated"),
    );
  });

  it("rejects linking a target that is not signed", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "shortlisted" });
    seedPlayer(db);
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("rejects a squad player outside the club", async () => {
    const db = new FakeSqlClient();
    seedSignedTarget(db);
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("rejects a squad player already linked to another target", async () => {
    const db = new FakeSqlClient();
    seedSignedTarget(db);
    seedTargets(db, {
      id: "targets-2",
      status: "signed",
      squad_player_id: PLAYER,
    });
    seedPlayer(db);
    const service = new TargetsService(db);

    await assert.rejects(
      () => service.linkPlayer(CLUB, "user-1", "targets-1", PLAYER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });
});

describe("TargetsService profile fields", () => {
  const profile = {
    dateOfBirth: "2004-03-09",
    nationality: "Brazil",
    preferredFoot: "left",
    heightCm: 181,
    currentLeague: "Serie A",
    profileUrl: "https://example.com/players/1",
  };

  it("creates a target with the extended profile and maps it back", async () => {
    const db = new FakeSqlClient();
    const service = new TargetsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "A. Player",
      position: "CM",
      ...profile,
    });

    assert.equal(record.dateOfBirth, "2004-03-09");
    assert.equal(record.nationality, "Brazil");
    assert.equal(record.preferredFoot, "left");
    assert.equal(record.heightCm, 181);
    assert.equal(record.currentLeague, "Serie A");
    assert.equal(record.profileUrl, "https://example.com/players/1");
    assert.equal(db.tables.recruit_targets[0]!.date_of_birth, "2004-03-09");
  });

  it("leaves existing rows without profile data readable", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { title: "Old row" });
    const service = new TargetsService(db);

    const record = await service.get(CLUB, "targets-1");

    assert.equal(record.dateOfBirth, undefined);
    assert.equal(record.heightCm, undefined);
  });

  it("updates profile fields without touching the status", async () => {
    const db = new FakeSqlClient();
    seedTargets(db, { status: "monitoring" });
    const service = new TargetsService(db);

    const record = await service.update(CLUB, "user-1", "targets-1", {
      nationality: "Spain",
      heightCm: 190,
    });

    assert.equal(record.nationality, "Spain");
    assert.equal(record.heightCm, 190);
    assert.equal(record.status, "monitoring");
  });
});

describe("TargetsService list filters", () => {
  function seedMany(db: FakeSqlClient) {
    db.seed("recruit_targets", [
      { id: "t1", club_id: CLUB, title: "Ana Silva", position: "CM", current_club: "Santos FC", status: "discovered", created_at: "2026-02-01T00:00:00.000Z" },
      { id: "t2", club_id: CLUB, title: "Bruno Costa", position: "ST", current_club: "Santos FC", status: "monitoring", created_at: "2026-02-02T00:00:00.000Z" },
      { id: "t3", club_id: CLUB, title: "Carla Silva", position: "CB", current_club: "Porto", status: "monitoring", created_at: "2026-02-03T00:00:00.000Z" },
      { id: "t4", club_id: "other-club", title: "Dan Silva", position: "CM", current_club: "Santos FC", status: "discovered", created_at: "2026-02-04T00:00:00.000Z" },
    ]);
  }

  it("filters by position", async () => {
    const db = new FakeSqlClient();
    seedMany(db);
    const result = await new TargetsService(db).list(CLUB, { position: "cm" });
    assert.deepEqual(result.data.map((r) => r.id), ["t1"]);
  });

  it("filters by current club and combines with status", async () => {
    const db = new FakeSqlClient();
    seedMany(db);
    const service = new TargetsService(db);
    assert.equal((await service.list(CLUB, { currentClub: "santos" })).data.length, 2);
    const both = await service.list(CLUB, { currentClub: "santos", status: "monitoring" });
    assert.deepEqual(both.data.map((r) => r.id), ["t2"]);
  });

  it("searches by player name and never leaks another club", async () => {
    const db = new FakeSqlClient();
    seedMany(db);
    const result = await new TargetsService(db).list(CLUB, { search: "silva" });
    assert.deepEqual(result.data.map((r) => r.id).sort(), ["t1", "t3"]);
    assert.equal(result.meta.total, 2);
  });

  it("escapes LIKE wildcards in user input", async () => {
    const db = new FakeSqlClient();
    seedMany(db);
    await new TargetsService(db).list(CLUB, { search: "50%_off" });
    const params = db.statements.flatMap((s) => s.params);
    assert.ok(params.includes("%50\\%\\_off%"));
  });
});

describe("targets schemas (profile fields)", () => {
  it("accepts a full profile", () => {
    const parsed = createSchema.parse({
      title: "A. Player",
      dateOfBirth: "2004-03-09",
      nationality: "Brazil",
      preferredFoot: "both",
      heightCm: 181,
      currentLeague: "Serie A",
      profileUrl: "https://example.com/p/1",
    });
    assert.equal(parsed.preferredFoot, "both");
  });

  it("rejects bad foot, height, date and non-http URLs", () => {
    for (const bad of [
      { preferredFoot: "head" },
      { heightCm: 50 },
      { heightCm: 181.5 },
      { dateOfBirth: "09/03/2004" },
      { profileUrl: "javascript:alert(1)" },
      { profileUrl: "ftp://example.com/p" },
    ]) {
      assert.equal(createSchema.safeParse({ title: "A", ...bad }).success, false, JSON.stringify(bad));
    }
  });

  it("keeps updates partial and list filters optional", () => {
    assert.equal(updateSchema.safeParse({ heightCm: 190 }).success, true);
    const q = listQuerySchema.parse({ position: "CM", currentClub: "Santos", search: "ana" });
    assert.equal(q.position, "CM");
    assert.equal(q.pageSize, 25);
  });
});
