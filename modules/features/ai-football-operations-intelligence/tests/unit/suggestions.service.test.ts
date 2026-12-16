import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import {
  SuggestionsService,
  parseGeneratedRecommendations,
} from "../../services/suggestions.service.ts";
import { AIOPS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSuggestions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "suggestions-1",
    club_id: CLUB,
    title: null,
    agent_id: null,
    rationale: null,
    decided_by_id: null,
    decided_at: null,
    status: "proposed",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("aiops_suggestions", [row]);
  return row;
}

describe("SuggestionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SuggestionsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "proposed");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "aiops.suggestions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db);
    const service = new SuggestionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SuggestionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Accept emits an accepted event", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "proposed" });
    const service = new SuggestionsService(db);

    const record = await service.accept(CLUB, "user-1", "suggestions-1");

    assert.equal(record.status, "accepted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.suggestions.accepted"),
    );
  });

  it("Reject emits a rejected event", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "proposed" });
    const service = new SuggestionsService(db);

    const record = await service.reject(CLUB, "user-1", "suggestions-1");

    assert.equal(record.status, "rejected");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.suggestions.rejected"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "rejected" });
    const service = new SuggestionsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "suggestions-1", {
          status: "proposed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AIOPS_ERROR_CODES.SUGGESTIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedSuggestions(db, { status: "proposed" });
    const service = new SuggestionsService(db);

    const record = await service.update(CLUB, "user-1", "suggestions-1", {
      status: "accepted",
    });

    assert.equal(record.status, "accepted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.suggestions.accepted"),
    );
  });

  it("returns 503 when the AI provider is not configured", async () => {
    const db = new FakeSqlClient();
    const service = new SuggestionsService(db);
    const previous = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      await assert.rejects(
        () => service.generate(CLUB, "user-1", {}),
        (error: unknown) =>
          error instanceof HttpError && error.status === 503,
      );
    } finally {
      if (previous !== undefined) process.env.GEMINI_API_KEY = previous;
    }
  });

  it("generates recommendations via Gemini and stores them as proposed", async () => {
    const db = new FakeSqlClient();
    // Seed the evidence set so invoice:inv-1 verifies; the bogus
    // invoice:ghost ref must be dropped by verification.
    db.seedEvidence("fin_invoices", [
      { id: "inv-1", label: "INV-100 amount 1200.00 (paid)" },
    ]);
    const service = new SuggestionsService(db);
    const previousKey = process.env.GEMINI_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = "test-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify([
                      {
                        title: "Renegotiate Kit Sponsor",
                        category: "finance",
                        explanation: "Sponsor contract expires soon.",
                        rationale: "Avoid a coverage gap.",
                        supportingRefs: [
                          { type: "invoice", id: "inv-1", label: "INV-100" },
                          { type: "invoice", id: "ghost", label: "HALLUCINATED" },
                        ],
                      },
                      { title: "", category: "bad" }, // dropped: no title
                    ]),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;
    try {
      const records = await service.generate(CLUB, "user-1", { count: 3 });

      assert.equal(records.length, 1);
      assert.equal(records[0]!.status, "proposed");
      assert.equal(records[0]!.title, "Renegotiate Kit Sponsor");
      assert.equal(records[0]!.category, "finance");
      // Only the verified reference survives; the hallucinated id is dropped.
      assert.deepEqual(records[0]!.supportingRefs, [
        {
          type: "invoice",
          id: "inv-1",
          label: "INV-100 amount 1200.00 (paid)",
          verified: true,
        },
      ]);
      assert.ok(
        db.outboxEvents().some(
          (e) => e.event_type === "aiops.suggestions.created",
        ),
      );
    } finally {
      globalThis.fetch = previousFetch;
      if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousKey;
    }
  });

  it("drops every supporting ref when no club evidence exists", async () => {
    const db = new FakeSqlClient();
    const service = new SuggestionsService(db);
    const previousKey = process.env.GEMINI_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = "test-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify([
                      {
                        title: "Unsourced tip",
                        category: "general",
                        explanation: "No citable records.",
                        rationale: "Evidence set was empty.",
                        supportingRefs: [
                          { type: "invoice", id: "inv-x", label: "X" },
                        ],
                      },
                    ]),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;
    try {
      const records = await service.generate(CLUB, "user-1", { count: 1 });

      assert.equal(records.length, 1);
      assert.equal(records[0]!.supportingRefs, undefined);
    } finally {
      globalThis.fetch = previousFetch;
      if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousKey;
    }
  });

  /**
   * Run SuggestionsService.generate with a stubbed Gemini response
   * containing the supplied recommendations.
   */
  async function generateWithRefs(
    db: FakeSqlClient,
    recommendations: Record<string, unknown>[],
  ) {
    const service = new SuggestionsService(db);
    const previousKey = process.env.GEMINI_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = "test-key";
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(recommendations) }],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;
    try {
      return await service.generate(CLUB, "user-1", { count: 5 });
    } finally {
      globalThis.fetch = previousFetch;
      if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = previousKey;
    }
  }

  it("verifies evidence from training, GPS, performance, recruitment and tactical records", async () => {
    const db = new FakeSqlClient();
    db.seedEvidence("coach_sessions", [
      { id: "ts-1", label: "Tactical session (2026-02-01, completed)" },
    ]);
    db.seedEvidence("perf_gps_imports", [
      { id: "gps-1", label: "polar session-1 (imported, 42 rows)" },
    ]);
    db.seedEvidence("perf_metric_observations", [
      { id: "pm-1", label: "sprint_speed 28.4 km/h (2026-02-01)" },
    ]);
    db.seedEvidence("recruit_targets", [
      { id: "rt-1", label: "First-team striker (ST, open)" },
    ]);
    db.seedEvidence("recruit_scouting_reports", [
      { id: "sr-1", label: "Regional scouting (submitted)" },
    ]);
    db.seedEvidence("tact_game_plans", [
      { id: "gp-1", label: "High press 4-3-3 (active)" },
    ]);
    db.seedEvidence("tact_lineups", [
      { id: "lu-1", label: "Game plan gp-1 (confirmed)" },
    ]);

    const records = await generateWithRefs(db, [
      {
        title: "Conditioning review",
        category: "performance",
        explanation: "GPS load is rising.",
        rationale: "Verified imports show the trend.",
        supportingRefs: [
          { type: "training_session", id: "ts-1" },
          { type: "gps_import", id: "gps-1" },
          { type: "performance_metric", id: "pm-1" },
          { type: "recruit_target", id: "rt-1" },
          { type: "scouting_report", id: "sr-1" },
          { type: "tactical_plan", id: "gp-1" },
          { type: "tactical_lineup", id: "lu-1" },
          { type: "gps_import", id: "ghost", label: "HALLUCINATED" },
        ],
      },
    ]);

    assert.equal(records.length, 1);
    const refs = records[0]!.supportingRefs!;
    assert.equal(refs.length, 7);
    for (const ref of refs) {
      assert.equal(ref.verified, true);
    }
    assert.deepEqual(
      refs.map((r) => `${r.type}:${r.id}`),
      [
        "training_session:ts-1",
        "gps_import:gps-1",
        "performance_metric:pm-1",
        "recruit_target:rt-1",
        "scouting_report:sr-1",
        "tactical_plan:gp-1",
        "tactical_lineup:lu-1",
      ],
    );
    // The fabricated GPS id was dropped by verification.
    assert.ok(!refs.some((r) => r.id === "ghost"));
  });

  it("does not verify evidence belonging to another club", async () => {
    const db = new FakeSqlClient();
    db.seedEvidence("coach_sessions", [
      { id: "ts-own", label: "Own session", club_id: CLUB },
      { id: "ts-other", label: "Other club session", club_id: "club-2" },
    ]);

    const records = await generateWithRefs(db, [
      {
        title: "Training load",
        category: "performance",
        explanation: "Review sessions.",
        rationale: "Cite real sessions.",
        supportingRefs: [
          { type: "training_session", id: "ts-own" },
          { type: "training_session", id: "ts-other" },
        ],
      },
    ]);

    assert.equal(records.length, 1);
    assert.deepEqual(records[0]!.supportingRefs, [
      {
        type: "training_session",
        id: "ts-own",
        label: "Own session",
        verified: true,
      },
    ]);
  });
});

describe("parseGeneratedRecommendations", () => {
  it("parses a bare JSON array", () => {
    const items = parseGeneratedRecommendations(
      JSON.stringify([{ title: "One" }, { title: "Two" }]),
      5,
    );
    assert.equal(items.length, 2);
    assert.equal(items[0]!.title, "One");
  });

  it("extracts JSON from fenced/prose output and enforces the cap", () => {
    const text =
      "Here you go:\n```json\n" +
      JSON.stringify([{ title: "A" }, { title: "B" }, { title: "C" }]) +
      "\n```";
    const items = parseGeneratedRecommendations(text, 2);
    assert.equal(items.length, 2);
  });

  it("returns empty for non-JSON or non-array output", () => {
    assert.deepEqual(parseGeneratedRecommendations("no json here", 3), []);
    assert.deepEqual(parseGeneratedRecommendations('{"a":1}', 3), []);
  });

  it("drops entries without a title and sanitises refs", () => {
    const items = parseGeneratedRecommendations(
      JSON.stringify([
        { title: "Keep", supportingRefs: [{ type: "task" }, "junk", { type: "t", id: "1" }] },
        { explanation: "no title" },
      ]),
      5,
    );
    assert.equal(items.length, 1);
    assert.deepEqual(items[0]!.supportingRefs, [
      { type: "t", id: "1", label: undefined },
    ]);
  });
});
