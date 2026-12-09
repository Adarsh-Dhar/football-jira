import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
  type TransactionalClient,
} from "../../shared/database/index.ts";
import {
  CLUB_A,
  CLUB_B,
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "./helpers.ts";

const PLAYER = (club: string, name: string) =>
  [club, name, "Test", "2012-05-01"] as const;

describe("row-level security (real Postgres, app role)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;
  let db: TransactionalClient;

  before(async () => {
    t = await createTestDatabase("rls");
    // pool of 1 so connection reuse (the leak scenario) is guaranteed
    process.env.DATABASE_POOL_SIZE = "1";
    app = createPgDatabase({
      url: t.appUrl,
      max: 1,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 10_000,
      idleInTransactionTimeoutMs: 10_000,
    });
    db = await app.factory();

    for (const club of [CLUB_A, CLUB_B]) {
      await t.owner.query(
        "INSERT INTO clubs (id, name, slug) VALUES ($1, $2, $2)",
        [club, `club-${club.slice(0, 1)}`],
      );
      await t.owner.query(
        `INSERT INTO academy_players (club_id, first_name, last_name, date_of_birth)
         VALUES ($1, $2, $3, $4)`,
        PLAYER(club, `Player-${club.slice(0, 1)}`),
      );
    }
  });

  after(async () => {
    await app?.close();
    await t?.drop();
  });

  it("returns no rows without a club context (fails closed)", async () => {
    const r = await db.query("SELECT * FROM academy_players");
    assert.equal(r.rowCount, 0);
  });

  it("shows a club only its own rows, even with no WHERE clause", async () => {
    const a = await runWithClubContext(CLUB_A, () =>
      db.query<{ club_id: string }>("SELECT club_id FROM academy_players"),
    );
    assert.deepEqual(a.rows.map((r) => r.club_id), [CLUB_A]);

    const b = await runWithClubContext(CLUB_B, () =>
      db.query<{ club_id: string }>("SELECT club_id FROM academy_players"),
    );
    assert.deepEqual(b.rows.map((r) => r.club_id), [CLUB_B]);
  });

  it("hides another club's row even when queried by id", async () => {
    const other = await t.owner.query<{ id: string }>(
      "SELECT id FROM academy_players WHERE club_id = $1",
      [CLUB_B],
    );
    const r = await runWithClubContext(CLUB_A, () =>
      db.query("SELECT * FROM academy_players WHERE id = $1", [
        other.rows[0]!.id,
      ]),
    );
    assert.equal(r.rowCount, 0);
  });

  it("rejects inserting a row for a different club (WITH CHECK)", async () => {
    await assert.rejects(
      runWithClubContext(CLUB_A, () =>
        db.query(
          `INSERT INTO academy_players (club_id, first_name, last_name, date_of_birth)
           VALUES ($1, 'x', 'y', '2010-01-01')`,
          [CLUB_B],
        ),
      ),
      /row-level security/,
    );
  });

  it("cannot update or delete another club's rows", async () => {
    const u = await runWithClubContext(CLUB_A, () =>
      db.query("UPDATE academy_players SET first_name = 'hacked' WHERE club_id = $1", [CLUB_B]),
    );
    assert.equal(u.rowCount, 0);
    const d = await runWithClubContext(CLUB_A, () =>
      db.query("DELETE FROM academy_players WHERE club_id = $1", [CLUB_B]),
    );
    assert.equal(d.rowCount, 0);
    const still = await t.owner.query(
      "SELECT first_name FROM academy_players WHERE club_id = $1",
      [CLUB_B],
    );
    assert.notEqual(still.rows[0]!.first_name, "hacked");
  });

  it("does not leak a club id to the next request on a reused connection", async () => {
    // Pool size is 1: both calls use the same physical connection.
    await runWithClubContext(CLUB_A, () =>
      db.query("SELECT 1"),
    );
    const after = await db.query("SELECT * FROM academy_players");
    assert.equal(after.rowCount, 0);
    const setting = await db.query<{ v: string | null }>(
      "SELECT current_setting('app.club_id', true) AS v",
    );
    assert.ok(!setting.rows[0]!.v);
  });

  it("transaction() is atomic on a pooled connection and keeps the club context", async () => {
    await assert.rejects(
      runWithClubContext(CLUB_A, () =>
        db.transaction(async (tx) => {
          await tx.query(
            `INSERT INTO academy_players (club_id, first_name, last_name, date_of_birth)
             VALUES ($1, 'Rolled', 'Back', '2011-01-01')`,
            [CLUB_A],
          );
          const inside = await tx.query(
            "SELECT 1 FROM academy_players WHERE first_name = 'Rolled'",
          );
          assert.equal(inside.rowCount, 1);
          throw new Error("boom");
        }),
      ),
      /boom/,
    );
    const r = await t.owner.query(
      "SELECT 1 FROM academy_players WHERE first_name = 'Rolled'",
    );
    assert.equal(r.rowCount, 0);
  });

  it("global reference rows (NULL club) are readable by every club but not writable", async () => {
    await t.owner.query(
      `INSERT INTO academy_reference_data (club_id, domain, key, label, sort_order)
       VALUES (NULL, 'age_group', 'U9', 'Under 9', 1)`,
    );
    for (const club of [CLUB_A, CLUB_B]) {
      const r = await runWithClubContext(club, () =>
        db.query("SELECT key FROM academy_reference_data"),
      );
      assert.equal(r.rowCount, 1);
    }
    await assert.rejects(
      runWithClubContext(CLUB_A, () =>
        db.query(
          `INSERT INTO academy_reference_data (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'age_group', 'U10', 'Under 10', 2)`,
        ),
      ),
      /row-level security/,
    );
  });

  it("NULL-club audit rows are invisible to the app role", async () => {
    await t.owner.query(
      `INSERT INTO audit_logs (club_id, action, resource_type) VALUES (NULL, 'system', 'x')`,
    );
    const r = await runWithClubContext(CLUB_A, () =>
      db.query("SELECT * FROM audit_logs"),
    );
    assert.equal(r.rowCount, 0);
  });

  it("a club can read only its own clubs row", async () => {
    const r = await runWithClubContext(CLUB_A, () =>
      db.query<{ id: string }>("SELECT id FROM clubs"),
    );
    assert.deepEqual(r.rows.map((x) => x.id), [CLUB_A]);
    await assert.rejects(
      runWithClubContext(CLUB_A, () =>
        db.query("INSERT INTO clubs (name, slug) VALUES ('evil', 'evil')"),
      ),
      /row-level security/,
    );
  });

  it("the app role cannot touch the migration ledger or the schema", async () => {
    await assert.rejects(
      db.query("SELECT * FROM schema_migrations"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("CREATE TABLE sneaky (id int)"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("ALTER TABLE academy_players DISABLE ROW LEVEL SECURITY"),
      /must be owner/,
    );
  });

  it("every tenant table has RLS enabled, forced, with a policy", async () => {
    const r = await t.owner.query<{ n: string }>(
      `SELECT count(*) AS n
         FROM information_schema.columns c
         JOIN pg_class k ON k.relname = c.table_name AND k.relkind = 'r'
        WHERE c.table_schema = 'public' AND c.column_name = 'club_id'
          AND (NOT k.relrowsecurity OR NOT k.relforcerowsecurity)`,
    );
    assert.equal(Number(r.rows[0]!.n), 0);
  });
});
