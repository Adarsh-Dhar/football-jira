import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  SKIP_REASON,
  createTestDatabase,
  ensureSquadPlayer,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { QueriesService } from "../../services/queries.service.ts";
import { BriefingsService } from "../../services/briefings.service.ts";

/**
 * AI workflow tests against real Postgres. The Gemini HTTP call is
 * stubbed via globalThis.fetch so the tests verify the full path:
 * club-context assembly, prompt construction, answer persistence
 * and briefing generation - plus the explicit "provider not
 * configured" fallback when GEMINI_API_KEY is absent.
 */
describe("AI queries + briefings workflow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GEMINI_API_KEY;
  let lastPrompt = "";

  function stubGemini(text: string) {
    globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
      lastPrompt = String(
        JSON.parse(String(init?.body ?? "{}"))?.contents?.[0]?.parts?.[0]
          ?.text ?? "",
      );
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text }] } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;
  }

  before(async () => {
    t = await createTestDatabase("aiops-queries-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    // Seed one squad player so the club-context block is non-empty.
    await ensureSquadPlayer(
      t,
      CLUB_A,
      "99999999-0000-4000-8000-0000000000a1",
    );
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    await app.close();
    await t.drop();
  });

  const withClub = <T>(
    fn: (queries: QueriesService, briefings: BriefingsService) => Promise<T>,
  ) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn(new QueriesService(db), new BriefingsService(db));
    });

  it("records the question with a clear notice when AI is not configured", async () => {
    delete process.env.GEMINI_API_KEY;
    const query = await withClub((queries) =>
      queries.create(CLUB_A, ACTOR, {
        title: "How is the squad shaped?",
        question: "How many players are in the squad?",
      }),
    );
    assert.match(query.answer ?? "", /not configured/i);
  });

  it("answers a query with club context injected into the prompt", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    stubGemini("The squad has 14 active players.");

    const query = await withClub((queries) =>
      queries.create(CLUB_A, ACTOR, {
        title: "Squad size check",
        question: "How many players are in the squad?",
      }),
    );

    assert.equal(query.answer, "The squad has 14 active players.");
    assert.equal(query.status, "answered");
    assert.match(lastPrompt, /CLUB CONTEXT:/);
    assert.match(lastPrompt, /How many players are in the squad\?/);
  });

  it("generates a briefing from club context", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    stubGemini("# Weekly briefing\n- All systems nominal");

    const briefing = await withClub((_, briefings) =>
      briefings.create(CLUB_A, ACTOR, {
        title: "Weekly operations",
        generate: true,
      }),
    );

    assert.equal(briefing.status, "ready");
    assert.match(briefing.content ?? "", /Weekly briefing/);
    assert.match(lastPrompt, /football operations briefing/);
  });
});
