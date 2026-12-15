#!/usr/bin/env node
// Regenerates shared/events/event-catalog.ts from every module's
// features/<module>/events/event-names.ts. Run from modules/:
//   node scripts/generate-event-catalog.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FEATURES = path.join(ROOT, "features");
const OUT = path.join(ROOT, "shared", "events", "event-catalog.ts");

const catalog = {};
for (const mod of readdirSync(FEATURES).sort()) {
  const file = path.join(FEATURES, mod, "events", "event-names.ts");
  if (!existsSync(file)) continue;
  const src = readFileSync(file, "utf8");
  const names = [
    ...src.matchAll(/"([a-z][a-z0-9_]*\.[a-z0-9_.]+)"/g),
  ].map((m) => m[1]);
  const events = [...new Set(names)].sort();
  catalog[mod] = {
    prefix: events.length ? events[0].split(".")[0] : mod,
    events,
  };
}

// The shared operations module publishes its own lifecycle events
// (shared.approval.*) from shared_event_outbox; include them under
// the "shared-operations" catalog key so the count invariant in
// relay.test.ts holds.
const SHARED_NAMES = path.join(
  ROOT,
  "shared",
  "events",
  "shared-event-names.ts",
);
if (existsSync(SHARED_NAMES)) {
  const src = readFileSync(SHARED_NAMES, "utf8");
  const names = [
    ...src.matchAll(/"([a-z][a-z0-9_]*\.[a-z0-9_.]+)"/g),
  ].map((m) => m[1]);
  const events = [...new Set(names)].sort();
  catalog["shared-operations"] = {
    prefix: events.length ? events[0].split(".")[0] : "shared",
    events,
  };
}

const header = `// GENERATED FILE - canonical event catalog for MATCHDAY OS.
// Maps every feature module (and the shared operations module) to
// the domain-event names it publishes, extracted from
// features/<module>/events/event-names.ts and
// shared/events/shared-event-names.ts. Regenerate
// with: node scripts/generate-event-catalog.mjs
// Consumers use this to subscribe by prefix or exact name without
// importing module internals.

export interface ModuleEventCatalogEntry {
  /** Event-name prefix, e.g. "squad" for "squad.player.created". */
  prefix: string;
  /** Every event name the module can publish. */
  events: readonly string[];
}

export const EVENT_CATALOG: Record<string, ModuleEventCatalogEntry> = `;

writeFileSync(OUT, header + JSON.stringify(catalog, null, 2) + ";\n");
const total = Object.values(catalog).reduce(
  (n, m) => n + m.events.length,
  0,
);
console.log(
  `event-catalog.ts: ${Object.keys(catalog).length} modules, ${total} events`,
);
