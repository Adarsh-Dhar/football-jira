import { describe, it, before } from "node:test";
import assert from "node:assert/strict";

import type { Request, Response } from "express";

import { FakeSqlClient } from "./fake-sql-client.ts";
import {
  closeDatabase,
  configureDatabase,
} from "../../database/index.ts";
import {
  requireGuardianAccess,
  requireGuardianConsent,
  requirePlayerAccess,
} from "../../middleware/index.ts";
import { configureAcademyAccess } from "../../services/access.providers.ts";
import type { AuthPrincipal } from "../../middleware/authenticate.ts";

const CLUB = "club-1";

function seed(db: FakeSqlClient) {
  db.seed("academy_players", [
    {
      id: "p-1",
      club_id: CLUB,
      first_name: "Amy",
      last_name: "Able",
      date_of_birth: "2014-05-01",
      gender: null,
      status: "active",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "p-2",
      club_id: CLUB,
      first_name: "Ben",
      last_name: "Best",
      date_of_birth: "2013-01-01",
      gender: null,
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
      email: null,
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
  ]);

  db.seed("guardian_consents", [
    {
      id: "c-1",
      club_id: CLUB,
      player_id: "p-1",
      guardian_id: "g-1",
      consent_type: "photography",
      status: "granted",
      granted_at: "2026-01-02T00:00:00Z",
      expires_at: null,
      withdrawn_at: null,
      purpose: "match day photos",
      version: null,
      valid_until: null,
      metadata: {},
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
}

function makeReq(
  auth: AuthPrincipal,
  params: Record<string, string> = {},
  query: Record<string, string> = {},
): Request {
  return {
    auth,
    clubId: CLUB,
    params,
    query,
    headers: {},
    body: {},
  } as unknown as Request;
}

function run(
  middleware: (req: Request, res: Response, next: (e?: unknown) => void) => unknown,
  req: Request,
): Promise<{ error?: { status?: number } }> {
  return new Promise((resolve) => {
    middleware(req, {} as Response, (error) =>
      resolve({ error: error as { status?: number } }),
    );
  });
}

const guardian: AuthPrincipal = {
  userId: "user-g",
  clubId: CLUB,
  guardianId: "g-1",
  permissions: [],
};

const staff: AuthPrincipal = {
  userId: "staff-1",
  clubId: CLUB,
  permissions: ["academy.players.read"],
};

describe("configureAcademyAccess", () => {
  const db = new FakeSqlClient();

  before(async () => {
    seed(db);
    await closeDatabase();
    configureDatabase(async () => db);
    configureAcademyAccess();
  });

  it("guardian can access their own player's record", async () => {
    const { error } = await run(
      requirePlayerAccess(),
      makeReq(guardian, { playerId: "p-1" }),
    );
    assert.equal(error, undefined);
  });

  it("guardian cannot access another child", async () => {
    const { error } = await run(
      requirePlayerAccess(),
      makeReq(guardian, { playerId: "p-2" }),
    );
    assert.equal(error?.status, 403);
  });

  it("staff with players.read can access any player", async () => {
    const { error } = await run(
      requirePlayerAccess(),
      makeReq(staff, { playerId: "p-2" }),
    );
    assert.equal(error, undefined);
  });

  it("guardian access passes for own guardian record", async () => {
    const { error } = await run(
      requireGuardianAccess(),
      makeReq(guardian, { guardianId: "g-1" }),
    );
    assert.equal(error, undefined);
  });

  it("guardian access passes for linked player context", async () => {
    const { error } = await run(
      requireGuardianAccess(),
      makeReq(guardian, { playerId: "p-1" }),
    );
    assert.equal(error, undefined);
  });

  it("guardian access denies unrelated player", async () => {
    const { error } = await run(
      requireGuardianAccess(),
      makeReq(guardian, { playerId: "p-2" }),
    );
    assert.equal(error?.status, 403);
  });

  it("consent check passes with a valid granted consent", async () => {
    const middleware = requireGuardianConsent({
      consentType: "photography",
      purpose: "match day photos",
    });
    const { error } = await run(
      middleware,
      makeReq(staff, { playerId: "p-1" }),
    );
    assert.equal(error, undefined);
  });

  it("consent check fails without a matching consent", async () => {
    const middleware = requireGuardianConsent({
      consentType: "travel",
      purpose: "away fixture",
    });
    const { error } = await run(
      middleware,
      makeReq(staff, { playerId: "p-1" }),
    );
    assert.equal(error?.status, 403);
  });
});
