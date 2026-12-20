import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  buildMatchIndex,
  discoverMatchDirs,
  parseEventsFile,
  parseLineupsFile,
  parseMatchesFile,
  resolveDataDir,
} from "../../integrations/statsbomb-open-data/statsbomb-event.parser.ts";
import {
  eventTime,
  mapEvent,
  STATSBOMB_SOURCE,
} from "../../integrations/statsbomb-open-data/statsbomb-event.mapper.ts";

function tmpRoot(): string {
  return mkdtempSync(join(tmpdir(), "statsbomb-"));
}

/** Build a minimal official-layout open-data tree. */
function makeOfficialTree(root: string): void {
  mkdirSync(join(root, "data", "matches", "2", "27"), { recursive: true });
  mkdirSync(join(root, "data", "events"), { recursive: true });
  mkdirSync(join(root, "data", "lineups"), { recursive: true });
  writeFileSync(
    join(root, "data", "matches", "2", "27.json"),
    JSON.stringify([
      {
        match_id: 3754217,
        match_date: "2015-09-19",
        kick_off: "11:45:00.000",
        competition: {
          competition_id: 2,
          country_name: "England",
          competition_name: "Premier League",
        },
        season: {
          season_id: 27,
          season_name: "2015/2016",
        },
        home_team: {
          home_team_id: 33,
          home_team_name: "Chelsea",
          home_team_gender: "male",
        },
        away_team: {
          away_team_id: 1,
          away_team_name: "Arsenal",
          away_team_gender: "male",
        },
        home_score: 2,
        away_score: 0,
        stadium: { id: 10, name: "Stamford Bridge" },
        match_status: "available",
      },
    ]),
  );
  writeFileSync(
    join(root, "data", "events", "3754217.json"),
    JSON.stringify([
      {
        id: "evt-1",
        index: 42,
        period: 1,
        minute: 12,
        second: 34,
        timestamp: "12:34.500",
        type: { id: 30, name: "Pass" },
        team: { id: 1, name: "Arsenal" },
        player: { id: 7, name: "Player A" },
      },
    ]),
  );
  writeFileSync(
    join(root, "data", "lineups", "3754217.json"),
    JSON.stringify([
      {
        team_id: 1,
        lineup: [
          {
            player_id: 7,
            player_name: "Player A",
            jersey_number: 9,
            position: { id: 27, name: "Centre Forward" },
          },
        ],
      },
    ]),
  );
}

describe("statsbomb-event.parser", () => {
  it("parses an official matches/<comp>/<season>.json index", () => {
    const dir = tmpRoot();
    makeOfficialTree(dir);
    const matches = parseMatchesFile(
      join(dir, "data", "matches", "2", "27.json"),
    );
    assert.equal(matches.length, 1);
    const m = matches[0];
    assert.equal(m.matchId, 3754217);
    assert.equal(m.homeTeam, "Chelsea");
    assert.equal(m.awayTeam, "Arsenal");
    assert.equal(m.homeScore, 2);
    assert.equal(m.awayScore, 0);
    assert.equal(m.competitionId, 2);
    assert.equal(m.seasonId, 27);
    assert.equal(m.matchDate, "2015-09-19");
    assert.equal(m.stadiumName, "Stamford Bridge");
    rmSync(dir, { recursive: true, force: true });
  });

  it("parses a legacy flat matches.json index", () => {
    const dir = tmpRoot();
    const file = join(dir, "matches.json");
    writeFileSync(
      file,
      JSON.stringify([
        {
          match_id: 3754217,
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
      ]),
    );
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
    writeFileSync(
      eventsPath,
      JSON.stringify([
        {
          id: 1,
          index: 125,
          period: 1,
          minute: 2,
          second: 5,
          timestamp: "02:05.000",
          type: { id: 16, name: "Shot" },
          player: { id: 7, name: "Player A" },
        },
      ]),
    );
    const events = parseEventsFile(eventsPath);
    assert.equal(events.length, 1);
    assert.equal(events[0].type?.name, "Shot");
    assert.equal(events[0].minute, 2);

    const lineupsPath = join(dir, "lineups.json");
    writeFileSync(
      lineupsPath,
      JSON.stringify([
        {
          team_id: 1,
          lineup: [
            {
              player_id: 7,
              player_name: "Player A",
              jersey_number: 9,
              position: { id: 27, name: "Centre Forward" },
            },
          ],
        },
      ]),
    );
    const players = parseLineupsFile(lineupsPath);
    assert.equal(players.length, 1);
    assert.equal(players[0].position?.name, "Centre Forward");

    assert.deepEqual(parseEventsFile(join(dir, "missing.json")), []);
    rmSync(dir, { recursive: true, force: true });
  });

  it("discovers matches in the official flat layout", () => {
    const root = tmpRoot();
    makeOfficialTree(root);
    // Repo root (contains data/) and the data dir itself both work.
    for (const base of [root, join(root, "data")]) {
      const found = discoverMatchDirs(base);
      assert.equal(found.length, 1);
      assert.equal(found[0].matchId, 3754217);
      assert.ok(found[0].eventsPath.endsWith("3754217.json"));
      assert.ok(found[0].lineupsPath.includes("lineups"));
    }
    rmSync(root, { recursive: true, force: true });
  });

  it("still discovers legacy per-match directories", () => {
    const root = tmpRoot();
    mkdirSync(join(root, "2", "matches", "3754217"), { recursive: true });
    mkdirSync(join(root, "2", "matches", "378875"), { recursive: true });
    writeFileSync(join(root, "2", "matches", "3754217", "events.json"), "[]");
    writeFileSync(join(root, "2", "matches", "378875", "events.json"), "[]");
    const found = discoverMatchDirs(root);
    assert.equal(found.length, 2);
    assert.ok(found.every((f) => Number.isFinite(f.matchId)));
    rmSync(root, { recursive: true, force: true });
  });

  it("builds a match index across official season files", () => {
    const root = tmpRoot();
    makeOfficialTree(root);
    const index = buildMatchIndex(root);
    const match = index.get(3754217);
    assert.ok(match);
    assert.equal(match.homeTeam, "Chelsea");
    assert.equal(match.competitionId, 2);
    rmSync(root, { recursive: true, force: true });
  });

  it("resolveDataDir accepts repo root or data dir", () => {
    const root = tmpRoot();
    mkdirSync(join(root, "data", "events"), { recursive: true });
    assert.equal(resolveDataDir(root), join(root, "data"));
    assert.equal(resolveDataDir(join(root, "data")), join(root, "data"));
    rmSync(root, { recursive: true, force: true });
  });
});

describe("statsbomb-event.mapper", () => {
  it("uses minute/second clock fields, never the sequence index", () => {
    // index=5 would wrongly imply 0:05 if used as a clock.
    assert.deepEqual(
      eventTime({ index: 5, minute: 67, second: 12 }),
      { minute: 67, second: 12 },
    );
    assert.deepEqual(eventTime({ index: 900, minute: 1, second: 0 }), {
      minute: 1,
      second: 0,
    });
  });

  it("falls back to the timestamp timecode when clock fields are absent", () => {
    assert.deepEqual(eventTime({ timestamp: "12:34.567" }), {
      minute: 12,
      second: 34.567,
    });
    assert.deepEqual(eventTime({ timestamp: "01:02:03.500" }), {
      minute: 62,
      second: 3.5,
    });
    assert.deepEqual(eventTime({}), {});
    assert.deepEqual(eventTime({ index: 42 }), {});
  });

  it("maps an event preserving source references without inventing data", () => {
    const mapped = mapEvent(
      {
        id: 42,
        index: 3660,
        period: 2,
        minute: 61,
        second: 0,
        timestamp: "61:00.000",
        type: { id: 16, name: "Shot" },
        team: { id: 1, name: "Arsenal" },
        player: { id: 7, name: "Player A" },
        relatedPlayer: { id: 9, name: "Player B" },
        location: [110, 40],
        shot: {
          outcome: { id: 97, name: "Goal" },
          body_part: { id: 12, name: "Right Foot" },
          under_pressure: true,
        },
        possessionTeam: { id: 1, name: "Arsenal" },
      },
      3754217,
    );

    assert.ok(mapped);
    assert.equal(mapped?.source, STATSBOMB_SOURCE);
    assert.equal(mapped?.matchId, 3754217);
    assert.equal(mapped?.eventId, 42);
    // Real clock time, not index-derived (index 3660 would be 61:00
    // by accident here, but minute/second are authoritative).
    assert.equal(mapped?.minute, 61);
    assert.equal(mapped?.second, 0);
    assert.equal(mapped?.timestamp, "61:00.000");
    assert.equal(mapped?.playerName, "Player A");
    assert.equal(mapped?.outcome, "Goal");
    assert.equal(mapped?.locationX, 110);
  });
});
