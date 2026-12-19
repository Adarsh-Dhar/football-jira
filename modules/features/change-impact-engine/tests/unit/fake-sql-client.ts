import type {
  QueryResult,
  SqlClient,
} from "../../academy-youth-development/database/index.ts";

/**
 * In-memory SqlClient for unit tests. It recognises the SQL
 * statement shapes emitted by the impact repositories and
 * applies them to in-memory tables. Not a general SQL engine.
 */

type Row = Record<string, unknown>;

const TABLES = [
  "impact_change_events",
  "impact_impact_assessments",
  "impact_affected_modules",
  "impact_action_plans",
  "impact_rules",
  "impact_workflow_templates",
  "impact_workflow_runs",
  "impact_event_outbox",
  "impact_audit_logs",
  "processed_events",
] as const;

type TableName = (typeof TABLES)[number];

const STATUS_DEFAULTS: Record<string, string> = {
  impact_change_events: "detected",
  impact_impact_assessments: "draft",
  impact_affected_modules: "pending",
  impact_action_plans: "open",
  impact_rules: "active",
  impact_workflow_templates: "draft",
  impact_workflow_runs: "running",
};

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `id-${String(idCounter).padStart(4, "0")}`;
}

function now(): string {
  return new Date().toISOString();
}

export class FakeSqlClient implements SqlClient {
  readonly tables: Record<TableName, Row[]> = Object.fromEntries(
    TABLES.map((t) => [t, [] as Row[]]),
  ) as Record<TableName, Row[]>;

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: TableName, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.impact_event_outbox;
  }

  async query<TRow = Row>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<TRow>> {
    this.statements.push({ text, params });
    const sql = text.replace(/\s+/g, " ").trim();
    const result = this.dispatch(sql, params);
    return { rows: result.rows as TRow[], rowCount: result.rowCount };
  }

  private ok(rows: Row[] = [], rowCount = rows.length) {
    return { rows, rowCount };
  }

  private dispatch(sql: string, params: unknown[]) {
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return this.ok();
    if (sql === "SELECT 1") return this.ok([{ "?column?": 1 }]);

    if (sql.startsWith("INSERT INTO")) {
      return this.insert(sql, params);
    }
    if (sql.startsWith("UPDATE ")) {
      return this.update(sql, params);
    }
    if (sql.startsWith("DELETE FROM")) {
      return this.remove(sql, params);
    }
    if (sql.startsWith("SELECT COUNT(*)")) {
      return this.count(sql, params);
    }
    if (sql.startsWith("SELECT ")) {
      return this.select(sql, params);
    }

    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ---------------------------------------------------------- insert --

  private insert(sql: string, p: unknown[]) {
    const table = sql.match(/INSERT INTO (\w+)/)?.[1] as
      | TableName
      | undefined;
    if (!table || !(table in this.tables)) {
      throw new Error(`FakeSqlClient: unknown insert target: ${sql}`);
    }

    // processed_events dedupe
    if (table === "processed_events") {
      const [consumer, eventId] = p as [string, string, string];
      const exists = this.tables.processed_events.some(
        (r) => r.consumer === consumer && r.event_id === eventId,
      );
      if (exists) return this.ok([], 0);
      const row: Row = {
        id: nextId(),
        consumer,
        event_id: eventId,
        club_id: p[2],
        created_at: now(),
      };
      this.tables.processed_events.push(row);
      return this.ok(sql.includes("RETURNING") ? [row] : []);
    }

    const colsMatch = sql.match(/\(([^)]*)\)\s*VALUES/);
    const cols = colsMatch
      ? colsMatch[1]!.split(",").map((c) => c.trim())
      : [];

    const row: Row = {
      id: nextId(),
      created_at: now(),
      updated_at: now(),
    };
    if (STATUS_DEFAULTS[table]) {
      row.status = STATUS_DEFAULTS[table];
    }

    cols.forEach((col, i) => {
      let value = p[i];
      // jsonb params arrive stringified; store parsed objects.
      if (
        typeof value === "string" &&
        sql.includes(`$${i + 1}::jsonb`)
      ) {
        try {
          value = JSON.parse(value);
        } catch {
          /* keep raw */
        }
      }
      row[col] = value ?? null;
    });

    this.tables[table].push(row);
    return this.ok(sql.includes("RETURNING") ? [row] : []);
  }

  // ---------------------------------------------------------- update --

  private update(sql: string, p: unknown[]) {
    // Jira approval reservation: the WHERE clause is the
    // concurrency guard, so it must be evaluated here - the
    // generic path would apply the SET unconditionally.
    if (
      sql.includes("jira_approval_token = $3") &&
      sql.includes("jira_issue_key IS NULL")
    ) {
      return this.acquireApprovalLock(sql, p);
    }
    const m = sql.match(
      /^UPDATE (\w+) SET (.+?) WHERE club_id = \$(\d+) AND id = \$(\d+)/,
    );
    if (!m) {
      throw new Error(`FakeSqlClient: unhandled update: ${sql}`);
    }
    const table = m[1] as TableName;
    const clubId = p[Number(m[3]) - 1];
    const id = p[Number(m[4]) - 1];
    const row = this.tables[table].find(
      (r) => r.club_id === clubId && r.id === id,
    );
    if (!row) return this.ok([], 0);

    const setPart = m[2]!;
    for (const assign of setPart.matchAll(
      /(\w+) = \$(\d+)(::jsonb)?/g,
    )) {
      const col = assign[1]!;
      const idx = Number(assign[2]) - 1;
      let value = p[idx];
      if (assign[3] && typeof value === "string") {
        try {
          value = JSON.parse(value);
        } catch {
          /* keep raw */
        }
      }
      row[col] = value;
    }
    if (!setPart.includes("updated_at")) {
      row.updated_at = now();
    }
    return this.ok(sql.includes("RETURNING") ? [row] : []);
  }

  /**
   * Mirrors ActionPlanRepository.acquireApprovalLock: params are
   * (clubId, actionPlanId, token, actorId, now, resumeToken?).
   * The row is only updated when it has no Jira key and either
   * no fresh lock, a stale lock, or a matching resume token.
   */
  private acquireApprovalLock(sql: string, p: unknown[]) {
    const [clubId, id, token, actorId, startedAt, resumeToken] = p as [
      string,
      string,
      string,
      string,
      string,
      string | null,
    ];
    const table = "impact_action_plans" as TableName;
    const row = this.tables[table].find(
      (r) => r.club_id === clubId && r.id === id,
    );
    const staleBefore = Date.now() - 10 * 60 * 1000;
    const lockStarted = row?.jira_approval_started_at
      ? new Date(String(row.jira_approval_started_at)).getTime()
      : NaN;
    const lockFresh = !Number.isNaN(lockStarted) && lockStarted >= staleBefore;
    const resumable =
      typeof resumeToken === "string" &&
      resumeToken.length > 0 &&
      row?.jira_approval_token === resumeToken;

    if (
      !row ||
      row.jira_issue_key != null ||
      (lockFresh && !resumable)
    ) {
      return this.ok([], 0);
    }

    row.jira_approval_token = token;
    row.jira_approval_actor_id = actorId;
    row.jira_approval_started_at = startedAt;
    row.updated_at = startedAt;
    return this.ok(sql.includes("RETURNING") ? [row] : []);
  }

  // ---------------------------------------------------------- delete --

  private remove(sql: string, _p: unknown[]) {
    if (sql.startsWith("DELETE FROM impact_event_outbox")) {
      const cutoff = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const kept = this.tables.impact_event_outbox.filter(
        (r) =>
          !(r.published_at != null && String(r.published_at) < cutoff),
      );
      const removed = this.tables.impact_event_outbox.length - kept.length;
      const removedRows = this.tables.impact_event_outbox.filter(
        (r) =>
          r.published_at != null && String(r.published_at) < cutoff,
      );
      this.tables.impact_event_outbox = kept;
      return this.ok(
        removedRows.map((r) => ({ id: r.id })),
        removed,
      );
    }
    throw new Error(`FakeSqlClient: unhandled delete: ${sql}`);
  }

  // ------------------------------------------------------------ count --

  private count(sql: string, p: unknown[]) {
    const table = sql.match(/FROM (\w+)/)?.[1] as TableName;
    const rows = this.filter(sql, p, table);
    return this.ok([{ count: String(rows.length) }]);
  }

  // ------------------------------------------------------------ select --

  private select(sql: string, p: unknown[]) {
    // claimPending-style raw selects on the outbox
    const table = sql.match(/FROM (\w+)/)?.[1] as TableName;
    let rows = this.filter(sql, p, table);

    if (/ORDER BY created_at DESC/.test(sql)) {
      rows = [...rows].sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at)),
      );
    } else if (/ORDER BY created_at/.test(sql)) {
      rows = [...rows].sort((a, b) =>
        String(a.created_at).localeCompare(String(b.created_at)),
      );
    }

    const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
    if (limitM) {
      const limit = Number(p[Number(limitM[1]) - 1]);
      const offset = Number(p[Number(limitM[2]) - 1]);
      rows = rows.slice(offset, offset + limit);
    } else {
      const limitM2 = sql.match(/LIMIT \$(\d+)/);
      if (limitM2 && !sql.includes("OFFSET")) {
        rows = rows.slice(0, Number(p[Number(limitM2[1]) - 1]));
      } else {
        const limitLit = sql.match(/LIMIT (\d+)/);
        if (limitLit) {
          rows = rows.slice(0, Number(limitLit[1]));
        }
      }
    }

    // SELECT id, event_type, payload ... claimPending shape
    if (sql.includes("event_type") && table === "impact_event_outbox") {
      return this.ok(
        rows.map((r) => ({
          id: r.id,
          event_type: r.event_type,
          payload: r.payload,
          created_at: r.created_at,
        })),
      );
    }

    return this.ok(rows);
  }

  // --------------------------------------------------------- filtering --

  /**
   * Applies the WHERE fragments emitted by the impact
   * repositories: `col = $n`, `col IS NOT DISTINCT FROM $n`,
   * `(col = $n OR col = '*')`, and `col = 'literal'`.
   */
  private filter(
    sql: string,
    p: unknown[],
    table: TableName,
  ): Row[] {
    let rows = [...this.tables[table]];

    const whereMatch = sql.match(/WHERE (.+?)( ORDER BY| LIMIT|$)/);
    if (!whereMatch) {
      return rows;
    }
    const where = whereMatch[1]!;

    // OR-group: (trigger_event = $n OR trigger_event = '*')
    const orGroups = where.matchAll(
      /\((\w+) = \$(\d+) OR \1 = '\*'\)/g,
    );
    for (const g of orGroups) {
      const col = g[1]!;
      const val = p[Number(g[2]) - 1];
      rows = rows.filter(
        (r) => r[col] === val || r[col] === "*",
      );
    }

    // Remove or-groups from the clause stream before AND parsing.
    const andPart = where
      .replace(/\(\w+ = \$\d+ OR \w+ = '\*'\)/g, "")
      .replace(/AND/g, " ");

    // IS NOT DISTINCT FROM
    for (const m of andPart.matchAll(
      /(\w+) IS NOT DISTINCT FROM \$(\d+)/g,
    )) {
      const col = m[1]!;
      const val = p[Number(m[2]) - 1];
      rows = rows.filter(
        (r) => (r[col] ?? null) === (val ?? null),
      );
    }

    // col = $n
    for (const m of andPart.matchAll(/(\w+) = \$(\d+)/g)) {
      const col = m[1]!;
      const val = p[Number(m[2]) - 1];
      rows = rows.filter((r) => r[col] === val);
    }

    // col = 'literal'
    for (const m of andPart.matchAll(/(\w+) = '([^']+)'/g)) {
      const col = m[1]!;
      const val = m[2]!;
      rows = rows.filter((r) => r[col] === val);
    }

    // col IS NOT NULL
    for (const m of andPart.matchAll(/(\w+) IS NOT NULL/g)) {
      const col = m[1]!;
      rows = rows.filter((r) => r[col] !== null && r[col] !== undefined);
    }

    // col IS NULL
    for (const m of andPart.matchAll(/(\w+) IS NULL/g)) {
      const col = m[1]!;
      rows = rows.filter((r) => r[col] === null || r[col] === undefined);
    }

    // Interval filters used by job queries (approximate).
    if (/created_at < now\(\) - interval/.test(where)) {
      rows = rows.filter(
        (r) =>
          typeof r.created_at === "string" &&
          r.created_at < now(),
      );
    }
    if (/updated_at < now\(\) - interval/.test(where)) {
      rows = rows.filter(
        (r) =>
          typeof r.updated_at === "string" &&
          r.updated_at < now(),
      );
    }
    if (/published_at IS NOT NULL/.test(where)) {
      rows = rows.filter((r) => r.published_at != null);
    }
    if (/published_at < now\(\)/.test(where)) {
      rows = rows.filter(
        (r) =>
          typeof r.published_at === "string" &&
          r.published_at < now(),
      );
    }

    return rows;
  }
}
