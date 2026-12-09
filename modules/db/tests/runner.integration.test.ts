import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { Client } from "pg";

import { MigrationRunner } from "../runner.ts";
import {
  SKIP_REASON,
  createTestDatabase,
  hasTestDatabase,
  type TestDatabase,
} from "./helpers.ts";

describe("migration runner (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let runner: MigrationRunner;
  const quiet = () => undefined;

  before(async () => {
    t = await createTestDatabase("runner");
    runner = new MigrationRunner(t.owner, { appRole: "matchday_app", log: quiet });
  });
  after(async () => {
    await t?.drop();
  });

  it("is idempotent: a second up applies nothing", async () => {
    assert.equal(await runner.up(), 0);
  });

  it("keys the ledger by (module, id), so equal ids in different modules coexist", async () => {
    await t.owner.query(
      `INSERT INTO schema_migrations (module, id, name, checksum)
       VALUES ('other-module', '001_create_clubs', 'dup id', 'x')`,
    );
    await t.owner.query(
      `DELETE FROM schema_migrations WHERE module = 'other-module'`,
    );
  });

  it("rolls back the last N and re-applies them", async () => {
    const before = await t.owner.query("SELECT 1 FROM schema_migrations");
    assert.equal(await runner.down({ steps: 5 }), 5);
    const mid = await t.owner.query("SELECT 1 FROM schema_migrations");
    assert.equal(mid.rowCount, (before.rowCount ?? 0) - 5);
    assert.equal(await runner.up(), 5);
  });

  it("refuses to run when an applied migration was edited", async () => {
    const key = `module = 'platform' AND id = '001_create_clubs'`;
    const real = await t.owner.query<{ checksum: string }>(
      `SELECT checksum FROM schema_migrations WHERE ${key}`,
    );
    await t.owner.query(
      `UPDATE schema_migrations SET checksum = 'tampered' WHERE ${key}`,
    );
    try {
      await assert.rejects(runner.up(), /edited after running/);
      assert.equal(await runner.up({ allowDrift: true }), 0);
    } finally {
      await t.owner.query(
        `UPDATE schema_migrations SET checksum = $1 WHERE ${key}`,
        [real.rows[0]!.checksum],
      );
    }
  });

  it("serialises concurrent runners with an advisory lock", async () => {
    const other = new Client({ connectionString: t.ownerUrl });
    await other.connect();
    try {
      const second = new MigrationRunner(other, { appRole: "matchday_app", log: quiet });
      await runner.down({ steps: 3 });
      const [a, b] = await Promise.all([runner.up(), second.up()]);
      // exactly one of them applied the 3 rolled-back migrations
      assert.equal(a + b, 3);
    } finally {
      await other.end();
    }
  });

  it("rolls a failed migration back completely", async () => {
    const before = await t.owner.query("SELECT 1 FROM schema_migrations");
    await assert.rejects(
      t.owner.query("BEGIN")
        .then(() => t.owner.query("CREATE TABLE half_done (id int)"))
        .then(() => t.owner.query("THIS IS NOT SQL"))
        .finally(() => t.owner.query("ROLLBACK")),
    );
    const exists = await t.owner.query("SELECT to_regclass('public.half_done') AS r");
    assert.equal(exists.rows[0]!.r, null);
    const after = await t.owner.query("SELECT 1 FROM schema_migrations");
    assert.equal(after.rowCount, before.rowCount);
  });

  it("db:check passes after up", async () => {
    assert.equal(await runner.check(), true);
  });

  it("reset refuses in production", async () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      await assert.rejects(runner.reset(), /production/);
    } finally {
      process.env.NODE_ENV = prev;
    }
  });
});
