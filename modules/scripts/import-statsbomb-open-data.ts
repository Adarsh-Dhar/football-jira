/**
 * Development-only StatsBomb Open Data importer.
 *
 * Reads a locally downloaded copy of the official
 * `statsbomb/open-data` repository (or just its `data/` directory)
 * and produces normalized research DTOs (JSONL on stdout or --out
 * file).
 *
 * Expected layout (resolved automatically):
 *   data/matches/<competition_id>/<season_id>.json   match metadata
 *   data/events/<match_id>.json                      event stream
 *   data/lineups/<match_id>.json                     player references
 *
 * HARD RULES:
 *   - Refuses to run when NODE_ENV=production.
 *   - Never fetches from the network.
 *   - Output is research data only — not a commercial player DB.
 *   - StatsBomb Open Data is free for research use; attribution and
 *     the StatsBomb terms of use still apply to any downstream use.
 *
 * Usage:
 *   tsx --env-file-if-exists=.env scripts/import-statsbomb-open-data.ts <open-data-dir|repo-root> [--out research.jsonl]
 */

import { writeFileSync } from "node:fs";

import {
  buildMatchIndex,
  discoverMatchDirs,
  parseEventsFile,
  parseLineupsFile,
} from "../features/recruitment-scouting-talent-identification/integrations/statsbomb-open-data/statsbomb-event.parser.ts";
import {
  mapEvent,
  summarizeMatch,
  STATSBOMB_SOURCE,
} from "../features/recruitment-scouting-talent-identification/integrations/statsbomb-open-data/statsbomb-event.mapper.ts";

function main(): void {
  if (process.env.NODE_ENV === "production") {
    console.error(
      "import-statsbomb-open-data is a development/research tool and refuses to run in production.",
    );
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const root = args.find((a) => !a.startsWith("--"));
  const outIdx = args.indexOf("--out");
  const outFile = outIdx >= 0 ? args[outIdx + 1] : undefined;

  if (!root) {
    console.error(
      "Usage: import-statsbomb-open-data.ts <open-data-dir|repo-root> [--out research.jsonl]",
    );
    process.exit(1);
  }

  const matches = discoverMatchDirs(root);
  if (matches.length === 0) {
    console.error(
      `No StatsBomb match exports found under ${root}. ` +
        "Expected data/events/<match_id>.json (official layout) or " +
        "<competition>/matches/<match_id>/events.json (legacy layout).",
    );
    process.exit(1);
  }

  // Match metadata lives in the competition/season matches files;
  // the index covers every competition and season present locally.
  const matchIndex = buildMatchIndex(root);

  const lines: string[] = [];
  let matchCount = 0;
  let eventCount = 0;
  let playerCount = 0;

  for (const { matchId, eventsPath, lineupsPath } of matches) {
    const events = parseEventsFile(eventsPath);
    const players = parseLineupsFile(lineupsPath);
    const matchRef = matchIndex.get(matchId) ?? {
      matchId,
      homeTeam: "",
      awayTeam: "",
    };

    const mapped = events
      .map((e) => mapEvent(e, matchId))
      .filter((e): e is NonNullable<typeof e> => e !== undefined);

    const summary = summarizeMatch(matchRef, players, mapped.length);
    lines.push(JSON.stringify({ kind: "match", ...summary }));
    for (const e of mapped) lines.push(JSON.stringify({ kind: "event", ...e }));

    matchCount += 1;
    eventCount += mapped.length;
    playerCount += players.length;
  }

  const output = `${lines.join("\n")}\n`;
  const footer = `# source=${STATSBOMB_SOURCE} matches=${matchCount} events=${eventCount} players=${playerCount}\n`;

  if (outFile) {
    writeFileSync(outFile, output);
    console.error(footer.trim());
    console.error(`Wrote ${matchCount} matches to ${outFile}`);
  } else {
    process.stdout.write(output);
    console.error(footer.trim());
  }
}

main();
