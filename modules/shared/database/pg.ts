import pg from "pg";

import { getActorUserId, getClubId } from "./context.ts";
import type {
  QueryResult,
  Row,
  SqlClient,
  TransactionalClient,
} from "./types.ts";
import type { PgConfig } from "./config.ts";

// DATE columns -> "YYYY-MM-DD" strings. The default parser builds a
// local-time Date, which shifts dates of birth across time zones.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export interface PgDatabase {
  /** Pass to configureDatabase(). */
  factory: () => Promise<TransactionalClient>;
  /** The underlying pool (health checks, shutdown, tests). */
  pool: pg.Pool;
  close(): Promise<void>;
}

function toResult<TRow>(r: pg.QueryResult): QueryResult<TRow> {
  return { rows: r.rows as TRow[], rowCount: r.rowCount ?? 0 };
}

async function setClub(
  conn: pg.PoolClient,
  clubId: string,
  actorUserId?: string,
): Promise<void> {
  // is_local = true: the setting dies with the transaction, so a
  // pooled connection can never carry one club's id into another
  // request.
  await conn.query("SELECT set_config('app.club_id', $1, true)", [
    clubId,
  ]);
  // Actor identity for policies that must verify WHO is asking,
  // not just which club. Same transaction-local lifetime.
  if (actorUserId) {
    await conn.query(
      "SELECT set_config('app.actor_user_id', $1, true)",
      [actorUserId],
    );
  }
}

export function createPgDatabase(config: PgConfig): PgDatabase {
  const pool = new pg.Pool({
    connectionString: config.url,
    max: config.max,
    connectionTimeoutMillis: config.connectionTimeoutMs,
    ssl: config.ssl ? { rejectUnauthorized: true } : undefined,
    statement_timeout: config.statementTimeoutMs,
    idle_in_transaction_session_timeout:
      config.idleInTransactionTimeoutMs,
    application_name: "matchday-modules",
  });

  // An idle client erroring (e.g. server restart) must not crash the
  // process; the pool discards it.
  pool.on("error", (err) => {
    console.error("[db] idle client error", err.message);
  });

  // 'connect' fires once per physical client when the pool creates
  // it. A checked-out client can still emit 'error' mid-query (e.g.
  // the server drops the connection); without a listener Node treats
  // it as an unhandled error event and crashes the process. Attach
  // the handler here so it is registered exactly once per client
  // rather than on every checkout.
  pool.on("connect", (client) => {
    client.on("error", (err) => {
      console.error("[db] client error", err.message);
    });
  });

  const txClient = (conn: pg.PoolClient): SqlClient => ({
    query: async <TRow = Row>(text: string, params?: unknown[]) =>
      toResult<TRow>(await conn.query(text, params as unknown[])),
  });

  const client: TransactionalClient = {
    async query<TRow = Row>(text: string, params?: unknown[]) {
      const clubId = getClubId();

      // No tenant context (migrations, health checks, system code):
      // plain pooled query. Tenant tables are RLS-protected for the
      // app role, so this sees no rows there - it fails closed.
      if (!clubId) {
        return toResult<TRow>(
          await pool.query(text, params as unknown[]),
        );
      }

      // Tenant context: run on one connection inside a transaction so
      // set_config and the query share a session.
      const conn = await pool.connect();
      try {
        await conn.query("BEGIN");
        await setClub(conn, clubId, getActorUserId());
        const r = await conn.query(text, params as unknown[]);
        await conn.query("COMMIT");
        return toResult<TRow>(r);
      } catch (error) {
        await conn.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        conn.release();
      }
    },

    async transaction<T>(fn: (tx: SqlClient) => Promise<T>) {
      const clubId = getClubId();
      const conn = await pool.connect();
      try {
        await conn.query("BEGIN");
        if (clubId) await setClub(conn, clubId, getActorUserId());
        const out = await fn(txClient(conn));
        await conn.query("COMMIT");
        return out;
      } catch (error) {
        await conn.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        conn.release();
      }
    },
  };

  return {
    factory: async () => client,
    pool,
    close: () => pool.end(),
  };
}
