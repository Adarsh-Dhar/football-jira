import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ConsentService } from "../../services/consent.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seed(db: FakeSqlClient) {
  db.seed("academy_players", [
    {
      id: "p-1",
      club_id: CLUB,
      first_name: "Amy",
      last_name: "Able",
      date_of_birth: "2014-05-01",
      gender: "female",
      status: "active",
      joined_at: "2026-01-01T00:00:00Z",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);

  db.seed("guardians", [
    {
      id: "g-ok",
      club_id: CLUB,
      user_id: null,
      first_name: "Can",
      last_name: "Consent",
      email: null,
      phone: null,
      address: null,
      emergency_contact: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "g-no",
      club_id: CLUB,
      user_id: null,
      first_name: "No",
      last_name: "Consent",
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
      id: "l-ok",
      club_id: CLUB,
      player_id: "p-1",
      guardian_id: "g-ok",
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
      id: "l-no",
      club_id: CLUB,
      player_id: "p-1",
      guardian_id: "g-no",
      relationship: "carer",
      is_primary: false,
      can_collect: true,
      can_consent: false,
      active: true,
      contact_permissions: [],
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ]);
}

describe("ConsentService.createRequest", () => {
  it("creates a pending request and history entry", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ConsentService(db);

    const consent = await service.createRequest(CLUB, "staff-1", {
      playerId: "p-1",
      guardianId: "g-ok",
      consentType: "photography",
      purpose: "match day photos",
      validUntil: "2027-01-01",
    });

    assert.equal(consent.status, "pending");
    assert.equal(
      db.tables.guardian_consent_history[0]?.action,
      "requested",
    );
    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_name === "academy.consent.requested",
      ),
    );
  });

  it("rejects when no active guardian relationship exists", async () => {
    const db = new FakeSqlClient();
    seed(db);
    db.seed("guardians", [
      {
        id: "g-stranger",
        club_id: CLUB,
        user_id: null,
        first_name: "Stranger",
        last_name: "Guardian",
        email: null,
        phone: null,
        address: null,
        emergency_contact: false,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);
    const service = new ConsentService(db);

    await assert.rejects(
      service.createRequest(CLUB, "staff-1", {
        playerId: "p-1",
        guardianId: "g-stranger",
        consentType: "photography",
        purpose: "x",
      }),
      (err: unknown) => err instanceof HttpError,
    );
  });
});

describe("ConsentService.approve", () => {
  async function pendingConsent(db: FakeSqlClient, guardianId: string) {
    const service = new ConsentService(db);
    return service.createRequest(CLUB, "staff-1", {
      playerId: "p-1",
      guardianId,
      consentType: "photography",
      purpose: "match day photos",
      validUntil: "2027-01-01",
    });
  }

  it("denies approval when can_consent is false", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ConsentService(db);
    const consent = await pendingConsent(db, "g-no");

    await assert.rejects(
      service.approve(CLUB, "staff-1", consent.id),
      (err: unknown) =>
        err instanceof HttpError && err.status === 403,
    );
    assert.equal(
      db.tables.guardian_consents.find((c) => c.id === consent.id)
        ?.status,
      "pending",
    );
  });

  it("grants when the guardian may consent", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ConsentService(db);
    const consent = await pendingConsent(db, "g-ok");

    const granted = await service.approve(
      CLUB,
      "staff-1",
      consent.id,
      "guardian confirmed",
    );

    assert.equal(granted.status, "granted");
    assert.ok(granted.grantedAt);
    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_name === "academy.consent.granted",
      ),
    );
    assert.ok(
      db.tables.guardian_consent_history.some(
        (h) => h.consent_id === consent.id && h.action === "approved",
      ),
    );
  });

  it("rejects double approval", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ConsentService(db);
    const consent = await pendingConsent(db, "g-ok");
    await service.approve(CLUB, "staff-1", consent.id);

    await assert.rejects(
      service.approve(CLUB, "staff-1", consent.id),
      (err: unknown) => err instanceof HttpError,
    );
  });
});

describe("ConsentService.withdraw and checkValidity", () => {
  it("withdraws a granted consent and reports invalid", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ConsentService(db);

    const consent = await service.createRequest(CLUB, "staff-1", {
      playerId: "p-1",
      guardianId: "g-ok",
      consentType: "photography",
      purpose: "match day photos",
    });
    await service.approve(CLUB, "staff-1", consent.id);

    const withdrawn = await service.withdraw(
      CLUB,
      "staff-1",
      consent.id,
      "no longer agreed",
    );
    assert.equal(withdrawn.status, "withdrawn");
    assert.ok(withdrawn.withdrawnAt);
    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_name === "academy.consent.withdrawn",
      ),
    );

    const check = await service.checkValidity(CLUB, {
      playerId: "p-1",
      consentType: "photography",
      purpose: "match day photos",
    });
    assert.equal(check.valid, false);
  });

  it("checkValidity returns valid for a granted unexpired consent", async () => {
    const db = new FakeSqlClient();
    seed(db);
    const service = new ConsentService(db);

    const consent = await service.createRequest(CLUB, "staff-1", {
      playerId: "p-1",
      guardianId: "g-ok",
      consentType: "travel",
      purpose: "away fixture travel",
    });
    await service.approve(CLUB, "staff-1", consent.id);

    const check = await service.checkValidity(CLUB, {
      playerId: "p-1",
      consentType: "travel",
      purpose: "away fixture travel",
    });
    assert.equal(check.valid, true);
    assert.equal(check.consent?.id, consent.id);
  });
});
