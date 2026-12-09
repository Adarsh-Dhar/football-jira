import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { PlayerService } from "../../services/player.service.ts";
import { HttpError } from "../../errors/app-error.ts";
import type { AuthPrincipal } from "../../middleware/authenticate.ts";

const CLUB = "club-1";

function staff(): AuthPrincipal {
  return {
    userId: "staff-1",
    clubId: CLUB,
    permissions: ["academy.players.read", "academy.players.create"],
  };
}

function guardianPrincipal(guardianId: string): AuthPrincipal {
  return {
    userId: "user-g",
    clubId: CLUB,
    guardianId,
    permissions: [],
  };
}

function coachPrincipal(): AuthPrincipal {
  return {
    userId: "user-coach",
    clubId: CLUB,
    permissions: ["academy.players.read"],
  };
}

function seedBase(db: FakeSqlClient) {
  db.seed("academy_players", [
    {
      id: "p-1",
      club_id: CLUB,
      first_name: "Amy",
      last_name: "Able",
      date_of_birth: "2014-05-01",
      gender: "female",
      status: "trial",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "p-2",
      club_id: CLUB,
      first_name: "Ben",
      last_name: "Best",
      date_of_birth: "2013-02-01",
      gender: "male",
      status: "active",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "p-3",
      club_id: CLUB,
      first_name: "Cid",
      last_name: "Cole",
      date_of_birth: "2012-03-01",
      gender: "male",
      status: "active",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("guardians", [
    {
      id: "g-1",
      club_id: CLUB,
      user_id: null,
      first_name: "Pat",
      last_name: "Parent",
      email: "pat@example.com",
      phone: null,
      address: null,
      emergency_contact: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "g-2",
      club_id: CLUB,
      user_id: null,
      first_name: "Sam",
      last_name: "Second",
      email: "sam@example.com",
      phone: null,
      address: null,
      emergency_contact: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("player_guardians", [
    {
      id: "l-1",
      club_id: CLUB,
      player_id: "p-1",
      guardian_id: "g-1",
      relationship: "parent",
      is_primary: true,
      can_collect: true,
      can_consent: true,
      active: true,
      contact_permissions: [],
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "l-2",
      club_id: CLUB,
      player_id: "p-2",
      guardian_id: "g-2",
      relationship: "parent",
      is_primary: true,
      can_collect: true,
      can_consent: true,
      active: true,
      contact_permissions: [],
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("academy_teams", [
    {
      id: "t-1",
      club_id: CLUB,
      name: "U12 Lions",
      age_group: "U12",
      category: "academy",
      season: "2026",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "t-2",
      club_id: CLUB,
      name: "U14 Tigers",
      age_group: "U14",
      category: "academy",
      season: "2026",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("team_players", [
    {
      id: "tp-1",
      club_id: CLUB,
      team_id: "t-1",
      player_id: "p-1",
      jersey_number: 7,
      role: "player",
      joined_at: "2026-01-01T00:00:00Z",
      left_at: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "tp-2",
      club_id: CLUB,
      team_id: "t-2",
      player_id: "p-3",
      jersey_number: null,
      role: "player",
      joined_at: "2026-01-01T00:00:00Z",
      left_at: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("academy_coaches", [
    {
      id: "c-1",
      club_id: CLUB,
      user_id: "user-coach",
      first_name: "Coach",
      last_name: "One",
      email: null,
      phone: null,
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("coach_team_assignments", [
    {
      id: "cta-1",
      club_id: CLUB,
      coach_id: "c-1",
      team_id: "t-1",
      role: "head_coach",
      started_at: "2026-01-01",
      ended_at: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("academy_reference_data", [
    {
      id: "ref-1",
      club_id: null,
      domain: "age_group",
      key: "U12",
      label: "Under 12",
      sort_order: 0,
      attributes: { minAge: 11, maxAge: 12 },
      active: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
}

describe("PlayerService.create", () => {
  it("creates player + guardian + consent + team in one transaction", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const player = await service.create(CLUB, "staff-1", {
      firstName: "New",
      lastName: "Player",
      dateOfBirth: "2015-06-15",
      gender: "male",
      status: "trial",
      teamId: "t-1",
      guardian: {
        firstName: "New",
        lastName: "Guardian",
        email: "ng@example.com",
        relationship: "parent",
        canConsent: true,
      },
      consents: [
        {
          consentType: "photography",
          purpose: "match day photos",
          validUntil: "2027-01-01",
        },
      ],
    });

    assert.equal(player.firstName, "New");
    assert.equal(player.status, "trial");

    // Guardian created and linked with consent permission.
    const link = db.tables.player_guardians.find(
      (l) => l.player_id === player.id,
    );
    assert.ok(link);
    assert.equal(link.can_consent, true);

    // Consent request created in pending state with history.
    const consent = db.tables.guardian_consents.find(
      (c) => c.player_id === player.id,
    );
    assert.ok(consent);
    assert.equal(consent.status, "pending");
    assert.equal(consent.purpose, "match day photos");
    assert.equal(
      db.tables.guardian_consent_history.filter(
        (h) => h.consent_id === consent.id && h.action === "requested",
      ).length,
      1,
    );

    // Team assignment recorded.
    assert.ok(
      db.tables.team_players.some(
        (tp) => tp.player_id === player.id && tp.team_id === "t-1",
      ),
    );

    // Domain events queued in the outbox.
    const events = db.outboxEvents().map((e) => e.event_name);
    assert.ok(events.includes("academy.player.created"));
    assert.ok(events.includes("academy.guardian.created"));
    assert.ok(events.includes("academy.consent.requested"));
    assert.ok(events.includes("academy.player.team_assigned"));
  });
});

describe("PlayerService.list scoping", () => {
  it("staff sees all club players", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const result = await service.list(CLUB, staff(), {});
    assert.equal(result.meta.total, 3);
    assert.deepEqual(
      result.data.map((p) => p.id).sort(),
      ["p-1", "p-2", "p-3"],
    );
  });

  it("guardian sees only their own child", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const result = await service.list(
      CLUB,
      guardianPrincipal("g-1"),
      {},
    );
    assert.deepEqual(
      result.data.map((p) => p.id),
      ["p-1"],
    );
  });

  it("guardian of another child sees nothing of p-2/p-3", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const result = await service.list(
      CLUB,
      guardianPrincipal("g-1"),
      {},
    );
    assert.ok(!result.data.some((p) => p.id === "p-2"));
    assert.ok(!result.data.some((p) => p.id === "p-3"));
  });

  it("coach sees only players on assigned teams", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const result = await service.list(CLUB, coachPrincipal(), {});
    assert.deepEqual(
      result.data.map((p) => p.id),
      ["p-1"],
    );
  });

  it("filters by status and team", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const byStatus = await service.list(CLUB, staff(), {
      status: "active",
    });
    assert.deepEqual(
      byStatus.data.map((p) => p.id).sort(),
      ["p-2", "p-3"],
    );

    const byTeam = await service.list(CLUB, staff(), { teamId: "t-2" });
    assert.deepEqual(
      byTeam.data.map((p) => p.id),
      ["p-3"],
    );
  });
});

describe("PlayerService.updateStatus", () => {
  it("allows trial -> active and emits status_changed", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    const player = await service.updateStatus(
      CLUB,
      "staff-1",
      "p-1",
      "active",
    );
    assert.equal(player.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => {
        if (e.event_name !== "academy.player.status_changed") {
          return false;
        }
        const event = e.payload as {
          payload?: { to?: string };
        };
        return event.payload?.to === "active";
      }),
    );
  });

  it("rejects invalid transitions", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    await assert.rejects(
      service.updateStatus(CLUB, "staff-1", "p-1", "graduated"),
      (err: unknown) =>
        err instanceof HttpError && err.status === 422,
    );
  });

  it("treats withdrawn and graduated as final", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    db.tables.academy_players.push({
      id: "p-9",
      club_id: CLUB,
      first_name: "Gone",
      last_name: "Player",
      date_of_birth: "2014-01-01",
      gender: null,
      status: "withdrawn",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    });
    const service = new PlayerService(db);

    await assert.rejects(
      service.updateStatus(CLUB, "staff-1", "p-9", "active"),
      (err: unknown) => err instanceof HttpError,
    );
  });

  it("returns 404 for unknown player", async () => {
    const db = new FakeSqlClient();
    seedBase(db);
    const service = new PlayerService(db);

    await assert.rejects(
      service.get(CLUB, "missing"),
      (err: unknown) =>
        err instanceof HttpError && err.status === 404,
    );
  });
});
