import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  discoverMatchDirs,
  parseEventsFile,
  parseLineupsFile,
  parseMatchesFile,
} from "../../integrations/statsbomb-open-data/statsbomb-event.parser.ts";
import {
  eventTime,
  mapEvent,
  STATSBOMB_SOURCE,
} from "../../integrations/statsbomb-open-data/statsbomb-event.mapper.ts";

function tmpRoot(): string {
  return mkdtempSync(join(tmpdir(), "statsbomb-"));
}

describe("statsbomb-event.parser", () => {
  it("parses a matches.json index", () => {
    const dir = tmpRoot();
    const file = join(dir, "matches.json");
    writeFileSync(file, JSON.stringify([
      {
        match_id: 378874,
        home_team_name: "Arsenal",
        away_team_name: "Chelsea",
        home_score: 2,
        away_score: 1,
        competition: 2,
        season: 27,
        match_date: "2023-08-12",
        stadium: { name: "Emirates Stadium" },
      },
      { bogus: true },
    ]));
    const matches = parseMatchesFile(file);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].homeTeam, "Arsenal");
    assert.equal(matches[0].homeScore, 2);
    assert.equal(matches[0].stadiumName, "Emirates Stadium");
    rmSync(dir, { recursive: true, force: true });
  });

  it("parses events and lineups files defensively", () => {
    const dir = tmpRoot();
    const eventsPath = join(dir, "events.json");
    writeFileSync(eventsPath, JSON.stringify([
      { id: 1, index: 125, period: 1, type: { id: 16, name: "Shot" }, player: { id: 7, name: "Player A" } },
    ]));
    const events = parseEventsFile(eventsPath);
    assert.equal(events.length, 1);
    assert.equal(events[0].type?.name, "Shot");

    const lineupsPath = join(dir, "lineups.json");
    writeFileSync(lineupsPath, JSON.stringify([
      { team_id: 1, lineup: [{ player_id: 7, player_name: "Player A", jersey_number: 9, position: { id: 27, name: "Centre Forward" } }] },
    ]));
    const players = parseLineupsFile(lineupsPath);
    assert.equal(players.length, 1);
    assert.equal(players[0].position?.name, "Centre Forward");

    assert.deepEqual(parseEventsFile(join(dir, "missing.json")), []);
    rmSync(dir, { recursive: true, force: true });
  });

  it("discovers match directories", () => {
    const root = tmpRoot();
    mkdirSync(join(root, "2", "matches", "378874"), { recursive: true });
    mkdirSync(join(root, "2", "matches", "378875"), { recursive: true });
    writeFileSync(join(root, "2", "matches", "378874", "events.json"), "[]");
    const found = discoverMatchDirs(root);
    assert.equal(found.length, 2);
    assert.ok(found.every((f) => Number.isFinite(f.matchId)));
    rmSync(root, { recursive: true, force: true });
  });
});

describe("statsbomb-event.mapper", () => {
  it("converts index seconds into minute/second", () => {
    assert.deepEqual(eventTime(125), { minute: 2, second: 5 });
    assert.deepEqual(eventTime(0), { minute: 0, second: 0 });
    assert.deepEqual(eventTime(undefined), {});
  });

  it("maps an event preserving source references without inventing data", () => {
    const mapped = mapEvent({
      id: 42,
      index: 3660,
      period: 2,
      type: { id: 16, name: "Shot" },
      team: { id: 1, name: "Arsenal" },
      player: { id: 7, name: "Player A" },
      relatedPlayer: { id: 9, name: "Player B" },
      location: [110, 40],
      shot: { outcome: { id: 97, name: "Goal" }, body_part: { id: 12, name: "Right Foot" }, under_pressure: true },
      possessionTeam: { id: 1, name: "Arsenal" },
    }, 378874);

    assert.ok(mapped);
    assert.equal(mapped.source, STATSBOMB_SOURCE);
    assert.equal(mapped.matchId, 378874);
    assert.equal(mapped.minute, 61);
    assert.equal(mapped.second, 0);
    assert.equal(mapped.eventType, "Shot");
    assert.equal(mapped.playerName, "Player A");
    assert.equal(mapped.relatedPlayerId, 9);
    assert.equal(mapped.locationX, 110);
    assert.equal(mapped.outcome, "Goal");
    assert.equal(mapped.underPressure, true);
  });

  it("returns undefined for unusable input and tolerates missing fields", () => {
    assert.equal(mapEvent(null as never, 1), undefined);
    const minimal = mapEvent({ index: 10 }, 2);
    assert.ok(minimal);
    assert.equal(minimal.eventType, undefined);
    assert.equal(minimal.playerId, undefined);
  });
});
