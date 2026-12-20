import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeHeader, parseCsv } from "../../utils/csv.utils.ts";

describe("parseCsv (RFC 4180)", () => {
  it("parses a simple header + rows", () => {
    const table = parseCsv("a,b,c\n1,2,3\n4,5,6\n");
    assert.deepEqual(table.headers, ["a", "b", "c"]);
    assert.deepEqual(table.rows, [
      ["1", "2", "3"],
      ["4", "5", "6"],
    ]);
  });

  it("keeps commas inside quoted cells", () => {
    const table = parseCsv('name,note\n"Doe, John","ran, jumped"\n');
    assert.deepEqual(table.rows, [["Doe, John", "ran, jumped"]]);
  });

  it("unescapes doubled quotes inside quoted cells", () => {
    const table = parseCsv('a,b\n"say ""hi""",x\n');
    assert.deepEqual(table.rows, [['say "hi"', "x"]]);
  });

  it("handles CRLF and LF endings identically", () => {
    const lf = parseCsv("a,b\n1,2\n3,4\n");
    const crlf = parseCsv("a,b\r\n1,2\r\n3,4\r\n");
    assert.deepEqual(crlf.rows, lf.rows);
  });

  it("handles a quoted cell containing an embedded newline", () => {
    const table = parseCsv('a,b\n"line1\nline2",x\n');
    assert.deepEqual(table.rows, [["line1\nline2", "x"]]);
  });

  it("strips a UTF-8 BOM and empty trailing rows", () => {
    const table = parseCsv("\uFEFFa,b\n1,2\n\n\n");
    assert.deepEqual(table.rows, [["1", "2"]]);
  });

  it("keeps empty optional cells as empty strings", () => {
    const table = parseCsv("a,b,c\n1,,3\n");
    assert.deepEqual(table.rows, [["1", "", "3"]]);
  });

  it("returns empty tables for empty input", () => {
    assert.deepEqual(parseCsv(""), { headers: [], rows: [] });
    assert.deepEqual(parseCsv("   \n  \n"), { headers: [], rows: [] });
  });
});

describe("normalizeHeader", () => {
  it("lowercases and collapses punctuation/space to underscores", () => {
    assert.equal(normalizeHeader("Total Distance (m)"), "total_distance_m");
    assert.equal(normalizeHeader("  High-Speed  Running "), "high_speed_running");
    assert.equal(normalizeHeader("player-id"), "player_id");
  });
});
