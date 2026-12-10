import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EmergencyContactService } from "../../services/emergency-contact.service.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("EmergencyContactService", () => {
  it("creates a restricted emergency contact and emits an event", async () => {
    const db = new FakeSqlClient();
    const service = new EmergencyContactService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Guardian Player",
    });

    const contact = await service.create(CLUB, "user-1", {
      playerId: player.id,
      contactName: "Pat Guardian",
      relationship: "parent",
      phone: "+15551234567",
    });

    assert.equal(contact.contactName, "Pat Guardian");
    assert.equal(contact.relationship, "parent");
    assert.ok(
      db
        .outboxEvents()
        .some(
          (e) => e.event_type === "squad.emergency_contact.created",
        ),
    );
  });

  it("updates contact details", async () => {
    const db = new FakeSqlClient();
    const service = new EmergencyContactService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Updated Contact Player",
    });

    const contact = await service.create(CLUB, "user-1", {
      playerId: player.id,
      contactName: "Old Name",
    });
    const updated = await service.update(
      CLUB,
      "user-1",
      contact.id,
      { contactName: "New Name", phone: "+15550000000" },
    );

    assert.equal(updated.contactName, "New Name");
    assert.ok(
      db
        .outboxEvents()
        .some(
          (e) => e.event_type === "squad.emergency_contact.updated",
        ),
    );
  });

  it("rejects contacts for unknown players", async () => {
    const db = new FakeSqlClient();
    const service = new EmergencyContactService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "missing-player",
          contactName: "Nobody",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.EMERGENCY_CONTACT_PLAYER_NOT_FOUND,
    );
  });
});
