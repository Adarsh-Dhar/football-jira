import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SetPieceService } from "../../services/set-piece.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSetPiece(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "sp-1",
    club_id: CLUB,
    name: "Corner near post",
    set_piece_type: "corner",
    diagram_ref: "diagrams/corner-1",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_set_pieces", [row]);
  return row;
}

describe("SetPieceService", () => {
  it("creates a set piece and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SetPieceService(db);

    const setPiece = await service.create(CLUB, "user-1", {
      name: "Corner near post",
      setPieceType: "corner",
    });

    assert.equal(setPiece.clubId, CLUB);
    assert.equal(setPiece.setPieceType, "corner");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(db.outboxEvents()[0]!.event_type, "tact.set_piece.created");
  });

  it("updates a set piece and emits an updated event", async () => {
    const db = new FakeSqlClient();
    seedSetPiece(db);
    const service = new SetPieceService(db);

    const updated = await service.update(CLUB, "user-1", "sp-1", {
      diagramRef: "diagrams/corner-2",
    });

    assert.equal(updated.diagramRef, "diagrams/corner-2");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "tact.set_piece.updated"),
    );
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SetPieceService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.SET_PIECE_NOT_FOUND,
    );
  });
});
