import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for player-performance-sports-science
 * unit tests. It recognises the SQL statements emitted by
 * the perf_* repositories/services and applies them to
 * in-memory tables. Not a general SQL engine - extend the
 * dispatch table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  perf_gps_imports: Row[];
  perf_athlete_mappings: Row[];
  perf_metric_observations: Row[];
  squad_players: Row[];
  perf_training_loads: Row[];
  perf_workload_alerts: Row[];
  perf_fitness_tests: Row[];
  perf_fitness_results: Row[];
  perf_programmes: Row[];
  perf_objectives: Row[];
  perf_review_meetings: Row[];
  perf_recovery_activities: Row[];
  perf_match_summaries: Row[];
  perf_audit_logs: Row[];
  perf_event_outbox: Row[];
  perf_reference_data: Row[];
  recruit_targets: Row[];
}

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${String(idCounter).padStart(4, "0")}`;
}

function now(): string {
  return new Date().toISOString();
}

const TABLE_NAMES = [
  "perf_gps_imports",
  "perf_athlete_mappings",
  "perf_metric_observations",
  "squad_players",
  "perf_training_loads",
  "perf_workload_alerts",
  "perf_fitness_tests",
  "perf_fitness_results",
  "perf_programmes",
  "perf_objectives",
  "perf_review_meetings",
  "perf_recovery_activities",
  "perf_match_summaries",
  "perf_audit_logs",
  "perf_event_outbox",
  "perf_reference_data",
  "recruit_targets",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  perf_gps_imports: {
    status: "pending",
    session_ref: null,
    imported_at: null,
    rows_total: 0,
    rows_imported: 0,
    rows_skipped: 0,
    import_errors: null,
  },
  perf_athlete_mappings: {},
  perf_metric_observations: {},
  squad_players: { status: "active" },
  perf_training_loads: {
    load_value: null,
    load_unit: null,
    source_ref: null,
  },
  perf_workload_alerts: {
    status: "open",
    raised_at: null,
  },
  perf_fitness_tests: {
    status: "planned",
    scheduled_on: null,
  },
  perf_fitness_results: { result_value: null },
  perf_programmes: {
    status: "draft",
    player_id: null,
    start_on: null,
  },
  perf_objectives: {
    status: "active",
    review_on: null,
  },
  perf_review_meetings: {
    status: "scheduled",
    player_id: null,
    summary: null,
  },
  perf_recovery_activities: {
    status: "scheduled",
    scheduled_at: null,
  },
  perf_match_summaries: { summary_ref: null },
  perf_audit_logs: {},
  perf_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  perf_reference_data: { club_id: null, active: true, sort_order: 0 },
  recruit_targets: {},
};

function tableFor(sql: string): TableName | null {
  for (const name of TABLE_NAMES) {
    if (sql.includes(` ${name} `) || sql.includes(`INTO ${name}`) ||
        sql.includes(`UPDATE ${name}`) || sql.includes(`FROM ${name}`)) {
      return name;
    }
  }
  return null;
}

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    perf_gps_imports: [],
    perf_athlete_mappings: [],
    perf_metric_observations: [],
    squad_players: [],
    perf_training_loads: [],
    perf_workload_alerts: [],
    perf_fitness_tests: [],
    perf_fitness_results: [],
    perf_programmes: [],
    perf_objectives: [],
    perf_review_meetings: [],
    perf_recovery_activities: [],
    perf_match_summaries: [],
    perf_audit_logs: [],
    perf_event_outbox: [],
    perf_reference_data: [],
    recruit_targets: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.perf_event_outbox;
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

    // Athlete-mapping upsert: INSERT ... ON CONFLICT DO UPDATE.
    if (
      sql.startsWith("INSERT INTO perf_athlete_mappings") &&
      sql.includes("ON CONFLICT")
    ) {
      return this.upsertAthleteMapping(params);
    }
    // Multi-row metric observation insert.
    if (sql.startsWith("INSERT INTO perf_metric_observations")) {
      return this.insertMetricObservations(sql, params);
    }
    // Aggregate metric query.
    if (sql.includes("SUM(metric_value)")) {
      return this.aggregateMetric(sql, params);
    }
    // Observation existence probe (natural-key duplicate check).
    if (
      sql.startsWith("SELECT id FROM perf_metric_observations") &&
      sql.includes("COALESCE(external_session_id")
    ) {
      return this.observationExists(sql, params);
    }
    // Single-column existence probes (squad_players, mappings,
    // recruitment targets).
    if (
      /^SELECT \w+ FROM (squad_players|perf_athlete_mappings|recruit_targets) WHERE/.test(
        sql,
      )
    ) {
      return this.probeSelect(sql, params);
    }

    if (sql.startsWith("INSERT INTO ")) return this.insert(sql, params);
    if (sql.startsWith("UPDATE ")) return this.update(sql, params);
    if (sql.startsWith("SELECT ")) return this.select(sql, params);

    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ------------------------------------------- metric pipeline ----

  private upsertAthleteMapping(params: unknown[]) {
    const [clubId, externalAthleteId, playerId, targetId, source] = params;
    const rows = this.tables.perf_athlete_mappings;
    const existing = rows.find(
      (r) =>
        r.club_id === clubId && r.external_athlete_id === externalAthleteId,
    );
    if (existing) {
      existing.player_id = playerId;
      existing.target_id = targetId;
      existing.source = source ?? null;
      existing.updated_at = now();
      return this.ok([{ ...existing }]);
    }
    const row: Row = {
      id: nextId("mapping"),
      club_id: clubId,
      external_athlete_id: externalAthleteId,
      player_id: playerId,
      target_id: targetId,
      source: source ?? null,
      created_at: now(),
      updated_at: now(),
    };
    rows.push(row);
    return this.ok([{ ...row }]);
  }

  private insertMetricObservations(sql: string, params: unknown[]) {
    const colMatch = sql.match(/INSERT INTO perf_metric_observations \(([^)]+)\)/);
    if (!colMatch) {
      throw new Error(`FakeSqlClient: bad metric INSERT: ${sql}`);
    }
    const columns = colMatch[1]!.split(",").map((c) => c.trim());
    const rowCount = params.length / columns.length;
    const inserted: Row[] = [];
    for (let r = 0; r < rowCount; r += 1) {
      const row: Row = {
        id: nextId("metric"),
        created_at: now(),
      };
      columns.forEach((col, c) => {
        row[col] = params[r * columns.length + c] ?? null;
      });
      this.tables.perf_metric_observations.push(row);
      inserted.push({ ...row });
    }
    return this.ok(inserted, inserted.length);
  }

  private observationExists(sql: string, params: unknown[]) {
    // WHERE club_id=$1 AND player_id=$2 AND metric_key=$3
    //   AND session_date=$4::date
    //   AND COALESCE(external_session_id,'')=COALESCE($5,'')
    const where = sql
      .split("WHERE ")[1]!
      .replace(/\s+LIMIT\s+\d+\s*$/i, "");
    const rows = this.filterRows("perf_metric_observations", where, params);
    return this.ok(rows.slice(0, 1).map((r) => ({ id: r.id })));
  }

  private probeSelect(sql: string, params: unknown[]) {
    const match = sql.match(
      /^SELECT (\w+) FROM (\w+)(?: \w+)? WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT .+)?$/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad probe SELECT: ${sql}`);
    }
    const [, col, table, where] = match;
    const rows = this.filterRows(table as TableName, where!, params);
    return this.ok(rows.slice(0, 1).map((r) => ({ [col!]: r[col!] })));
  }

  private aggregateMetric(sql: string, params: unknown[]) {
    // Params: clubId, metricKey, [playerId], [from], [to]
    const [clubId, metricKey, playerId, from, to] = params;
    const rows = this.tables.perf_metric_observations.filter((r) => {
      if (r.club_id !== clubId || r.metric_key !== metricKey) return false;
      if (playerId && r.player_id !== playerId) return false;
      if (from && String(r.session_date) < String(from)) return false;
      if (to && String(r.session_date) > String(to)) return false;
      return true;
    });
    const total = rows.reduce((sum, r) => sum + Number(r.metric_value ?? 0), 0);
    const sessions = new Set(rows.map((r) => r.external_session_id)).size;
    const latest = rows
      .map((r) => String(r.session_date ?? ""))
      .sort()
      .pop() ?? null;
    return this.ok([
      {
        total: total.toFixed(4),
        sessions: String(sessions),
        latest: latest ? latest.slice(0, 10) : null,
      },
    ]);
  }

  // ---------------------------------------------------------- insert --

  private insert(sql: string, params: unknown[]) {
    const match = sql.match(
      /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\)(?: RETURNING .+)?$/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad INSERT: ${sql}`);
    }

    const table = match[1] as TableName;
    const columns = match[2]!.split(",").map((c) => c.trim());
    const valuesPart = match[3]!;

    // Split top-level value expressions (no nested parens except COALESCE).
    const exprs: string[] = [];
    let depth = 0;
    let current = "";
    for (const ch of valuesPart) {
      if (ch === "(") depth += 1;
      if (ch === ")") depth -= 1;
      if (ch === "," && depth === 0) {
        exprs.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    exprs.push(current.trim());

    const rows = this.tables[table];
    const row: Row = {
      id: nextId(table.replace("perf_", "")),
      created_at: now(),
      updated_at: now(),
      ...INSERT_DEFAULTS[table],
    };

    columns.forEach((col, index) => {
      const expr = exprs[index] ?? "";
      const paramMatch = expr.match(/^\$(\d+)/);
      let value: unknown = null;
      if (paramMatch) {
        value = params[Number(paramMatch[1]) - 1] ?? null;
      } else {
        const literal = expr.match(/^'([^']*)'$/);
        if (literal) value = literal[1];
      }
      // COALESCE($n, 'default') -> param or literal default.
      const coalesce = expr.match(/COALESCE\(\$(\d+),\s*'([^']*)'\)/);
      if (coalesce) {
        const paramValue = params[Number(coalesce[1]) - 1];
        value = paramValue ?? coalesce[2];
      }
      row[col] = value;
    });

    rows.push(row);

    // Statements without RETURNING (audit writes) still succeed.
    if (!/RETURNING/.test(sql)) {
      return this.ok([], 1);
    }
    return this.ok([{ ...row }]);
  }

  // ----------------------------------------------------------- update --

  private update(sql: string, params: unknown[]) {
    const match = sql.match(
      /^UPDATE (\w+) SET (.+) WHERE club_id = \$(\d+) AND id = \$(\d+) RETURNING .+/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad UPDATE: ${sql}`);
    }

    const table = match[1] as TableName;
    const setPart = match[2]!;
    const clubId = params[Number(match[3]) - 1];
    const id = params[Number(match[4]) - 1];

    const row = this.tables[table].find(
      (r) => r.club_id === clubId && r.id === id,
    );
    if (!row) return this.ok([], 0);

    // SET assignments look like `col = $n` or `col = $n::date`.
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::\w+)?/g)) {
      row[m[1]!] = params[Number(m[2]) - 1];
    }
    row.updated_at = now();
    return this.ok([{ ...row }]);
  }

  // ------------------------------------------------------------ select --

  private select(sql: string, params: unknown[]) {
    // COUNT queries
    const countMatch = sql.match(
      /^SELECT COUNT\(\*\)::text AS count FROM (\w+)(?: (\w+))? WHERE (.+)$/,
    );
    if (countMatch) {
      const table = countMatch[1] as TableName;
      const rows = this.filterRows(table, countMatch[3]!, params);
      return this.ok([{ count: String(rows.length) }]);
    }

    // LEFT JOIN enrichment (squad_players / fixt_fixtures /
    // perf_fitness_tests for display names): the fake has no joined
    // tables, so strip join clauses and extra select columns.
    // WHERE clauses only reference the base-table alias, which
    // filterRows already understands.
    if (/SELECT \w+\.\*,/.test(sql) && sql.includes(" LEFT JOIN ")) {
      sql = sql
        .replace(/SELECT (\w+)\.\*,[\s\S]*?\bFROM\b/, "SELECT $1.* FROM")
        .replace(
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
    }

    // Paged list queries: SELECT x.* FROM t x WHERE ... ORDER BY ... LIMIT $n OFFSET $m
    const listMatch = sql.match(
      /^SELECT \w+\.\* FROM (\w+) \w+ WHERE (.+?) ORDER BY .+ LIMIT \$(\d+) OFFSET \$(\d+)$/,
    );
    if (listMatch) {
      const table = listMatch[1] as TableName;
      const where = listMatch[2]!;
      const limit = Number(params[Number(listMatch[3]) - 1]);
      const offset = Number(params[Number(listMatch[4]) - 1]);

      let rows = this.filterRows(table, where, params);
      rows = this.applyOrder(sql, rows);
      rows = rows.slice(offset, offset + limit);
      return this.ok(rows.map((r) => ({ ...r })));
    }

    // Simple equality lookups
    const simple = sql.match(
      /^SELECT (?:\w+\.)?\* FROM (\w+)(?: \w+)? WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT (?:\d+|\$\d+))?$/,
    );
    if (simple) {
      const table = simple[1] as TableName;
      const rows = this.filterRows(table, simple[2]!, params);
      return this.ok(this.applyOrder(sql, rows).map((r) => ({ ...r })));
    }

    throw new Error(`FakeSqlClient: unhandled SELECT: ${sql}`);
  }

  /** Apply ORDER BY <col> [DESC] when the statement has one. */
  private applyOrder(sql: string, rows: Row[]): Row[] {
    const orderMatch = sql.match(/ORDER BY [\w.]+(?:\s+(ASC|DESC))?/i);
    if (!orderMatch) return rows;
    const colMatch = sql.match(/ORDER BY ([\w.]+)/);
    const col = colMatch?.[1]?.split(".").pop() ?? "created_at";
    const desc = /DESC/i.test(orderMatch[0]);
    return [...rows].sort((a, b) => {
      const av = String(a[col] ?? "");
      const bv = String(b[col] ?? "");
      const cmp = av.localeCompare(bv);
      return desc ? -cmp : cmp;
    });
  }

  /**
   * Evaluate the WHERE fragments the perf repositories emit:
   * `col = $n`, `alias.col = $n`, `col >= $n`, `col <= $n`,
   * `col ILIKE $n`, optional `::type` casts, and
   * `col = 'literal'`, joined by AND.
   */
  private filterRows(
    table: TableName,
    where: string,
    params: unknown[],
  ): Row[] {
    const conditions = where
      .split(/ AND /i)
      .map((c) => c.trim())
      .filter(Boolean);

    return this.tables[table].filter((row) =>
      conditions.every((cond) => this.evalCondition(row, cond, params)),
    );
  }

  private evalCondition(
    row: Row,
    cond: string,
    params: unknown[],
  ): boolean {
    // col ILIKE $n
    let m = cond.match(/^(?:\w+\.)?(\w+) ILIKE \$(\d+)$/i);
    if (m) {
      const needle = String(params[Number(m[2]) - 1] ?? "")
        .replaceAll("%", "")
        .toLowerCase();
      return String(row[m[1]!] ?? "").toLowerCase().includes(needle);
    }

    // col >= $n / col <= $n (optional ::type cast)
    m = cond.match(/^(?:\w+\.)?(\w+)\s*(>=|<=)\s*\$(\d+)(?:::\w+)?$/i);
    if (m) {
      const left = String(row[m[1]!] ?? "");
      const right = String(params[Number(m[3]) - 1] ?? "");
      return m[2] === ">=" ? left >= right : left <= right;
    }

    // COALESCE(col[::type], '') = COALESCE($n, '')
    m = cond.match(
      /^COALESCE\((?:\w+\.)?(\w+)(?:::\w+)?,\s*''\)\s*=\s*COALESCE\(\$(\d+),\s*''\)$/i,
    );
    if (m) {
      const left = String(row[m[1]!] ?? "");
      const right = String(params[Number(m[2]) - 1] ?? "");
      return left === right;
    }

    // col = 'literal'
    m = cond.match(/^(?:\w+\.)?(\w+) = '([^']*)'$/i);
    if (m) {
      return row[m[1]!] === m[2];
    }

    // col = $n (optional ::type cast)
    m = cond.match(/^(?:\w+\.)?(\w+) = \$(\d+)(?:::\w+)?$/i);
    if (m) {
      return row[m[1]!] === params[Number(m[2]) - 1];
    }

    throw new Error(`FakeSqlClient: unsupported condition: ${cond}`);
  }
}
