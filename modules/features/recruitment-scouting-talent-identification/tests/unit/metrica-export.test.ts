import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { parseCsv, parseMetricaExport } from "../../integrations/metrica-playbase/metrica-export.parser.ts";
import {
  mapTaggedEvent,
  parseTimecodeMs,
  summarizeExport,
  METRICA_SOURCE,
} from "../../integrations/metrica-playbase/metrica-export.mapper.ts";

function tmpDir(): string {
  return mkdtempSync(join(tmpdir(), "metrica-"));
}

describe("metrica-export.parser", () => {
  it("parses a JSON array export", () => {
    const dir = tmpDir();
    const file = join(dir, "export.json");
    writeFileSync(
      file,
      JSON.stringify([
        { timecode: "12:05", player: "Player A", tag: "chances_created" },
        { timecode: "67:30.500", playerName: "Player B", eventType: "shot" },
      ]),
    );
    const rows = parseMetricaExport(file);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]["player"], "Player A");
    rmSync(dir, { recursive: true, force: true });
  });

  it("parses a JSON export wrapped under a container key", () => {
    const dir = tmpDir();
    const file = join(dir, "export.json");
    writeFileSync(
      file,
      JSON.stringify({
        session: "Matchday 1",
        events: [{ tag: "tackle", time: "03:10" }],
      }),
    );
    const rows = parseMetricaExport(file);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]["tag"], "tackle");
    rmSync(dir, { recursive: true, force: true });
  });

  it("parses a CSV export with quoted fields", () => {
    const dir = tmpDir();
    const file = join(dir, "export.csv");
    writeFileSync(
      file,
      [
        'Time,Player,Event,Notes',
        '"12:05","Player A","chance, created","good ball"',
        '"1:02:03","Player B","shot",""',
        "",
      ].join("\n"),
    );
    const rows = parseMetricaExport(file);
    assert.equal(rows.length, 2);
    assert.equal(rows[0]["Event"], "chance, created");
    assert.equal(rows[1]["Time"], "1:02:03");
    rmSync(dir, { recursive: true, force: true });
  });

  it("returns [] for missing or empty files", () => {
    assert.deepEqual(parseMetricaExport("/nonexistent/export.json"), []);
    const dir = tmpDir();
    const file = join(dir, "empty.json");
    writeFileSync(file, "  \n");
    assert.deepEqual(parseMetricaExport(file), []);
    rmSync(dir, { recursive: true, force: true });
  });

  it("parseCsv handles escaped quotes", () => {
    const rows = parseCsv('a,b\n"say ""hi""",x\n');
    assert.equal(rows[0]["a"], 'say "hi"');
  });
});

describe("metrica-export.mapper", () => {
  it("parses timecodes in seconds, ms and colon formats", () => {
    assert.equal(parseTimecodeMs("90"), 90_000);
    assert.equal(parseTimecodeMs("90500"), 90_500);
    assert.equal(parseTimecodeMs("12:05"), 725_000);
    assert.equal(parseTimecodeMs("12:05.500"), 725_500);
    assert.equal(parseTimecodeMs("1:02:03"), 3_723_000);
    assert.equal(parseTimecodeMs("bogus"), undefined);
    assert.equal(parseTimecodeMs(undefined), undefined);
  });

  it("maps a row preserving player references and timecodes", () => {
    const mapped = mapTaggedEvent({
      eventId: "e-1",
      match: "U23 vs Town",
      videoUrl: "https://youtu.be/abc",
      timecode: "12:34.500",
      period: "2nd half",
      tag: "through_ball",
      playerId: "4471",
      playerName: "Player A",
      jersey: "10",
      team: "Home",
      notes: "weight of pass",
      tags: "creative, final_third",
    });
    assert.ok(mapped);
    assert.equal(mapped?.source, METRICA_SOURCE);
    assert.equal(mapped?.eventId, "e-1");
    assert.equal(mapped?.matchRef, "U23 vs Town");
    assert.equal(mapped?.videoUrl, "https://youtu.be/abc");
    assert.equal(mapped?.timestampMs, 754_500);
    assert.equal(mapped?.timecode, "12:34.500");
    assert.equal(mapped?.matchPeriod, "2nd half");
    assert.equal(mapped?.eventType, "through_ball");
    assert.equal(mapped?.playerId, 4471);
    assert.equal(mapped?.playerName, "Player A");
    assert.equal(mapped?.jerseyNumber, 10);
    assert.equal(mapped?.teamName, "Home");
    assert.equal(mapped?.notes, "weight of pass");
    assert.deepEqual(mapped?.tags, ["creative", "final_third"]);
  });

  it("accepts alternate column spellings (CSV-style headers)", () => {
    const mapped = mapTaggedEvent({
      Time: "03:10",
      Player: "Player B",
      Event: "tackle",
      Half: "1",
    });
    assert.ok(mapped);
    assert.equal(mapped?.timestampMs, 190_000);
    assert.equal(mapped?.playerName, "Player B");
    assert.equal(mapped?.eventType, "tackle");
    assert.equal(mapped?.matchPeriod, "1");
  });

  it("skips rows with no usable signal and never invents fields", () => {
    assert.equal(mapTaggedEvent({}), undefined);
    assert.equal(mapTaggedEvent({ foo: "bar" }), undefined);
    const mapped = mapTaggedEvent({ tag: "clearance" });
    assert.ok(mapped);
    assert.equal(mapped?.timestampMs, undefined);
    assert.equal(mapped?.playerName, undefined);
    assert.deepEqual(mapped?.tags, []);
  });

  it("summarizeExport collects distinct player references", () => {
    const events = [
      mapTaggedEvent({ player: "A", time: "1:00" }),
      mapTaggedEvent({ player: "A", time: "2:00" }),
      mapTaggedEvent({ player: "B", playerId: "9", time: "3:00" }),
    ].filter((e): e is NonNullable<typeof e> => e !== undefined);
    const summary = summarizeExport(events, "export.csv");
    assert.equal(summary.eventCount, 3);
    assert.equal(summary.players.length, 2);
    assert.equal(summary.exportFile, "export.csv");
  });
});
