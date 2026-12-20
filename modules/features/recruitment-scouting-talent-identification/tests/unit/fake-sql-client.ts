import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for recruitment-scouting-talent-identification
 * unit tests. It recognises the SQL statements emitted by the
 * recruit_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  squad_players: Row[];
  hr_staff: Row[];
  fixt_fixtures: Row[];
  recruit_scout_accounts: Row[];
  recruit_approvals: Row[];
  recruit_due_diligence: Row[];
  recruit_medical_requests: Row[];
  recruit_meetings: Row[];
  recruit_reports: Row[];
  recruit_scouting_assignments: Row[];
  recruit_scouting_reports: Row[];
  recruit_shortlists: Row[];
  recruit_targets: Row[];
  recruit_trials: Row[];
  recruit_audit_logs: Row[];
  recruit_event_outbox: Row[];
  // SCOUT DESK v27
  recruit_scout_evaluation_templates: Row[];
  recruit_scout_evaluation_attributes: Row[];
  recruit_scout_report_attribute_ratings: Row[];
  recruit_scout_video_assets: Row[];
  recruit_scout_video_observations: Row[];
  recruit_scout_video_clips: Row[];
  recruit_external_player_cache: Row[];
  recruit_player_statistics_snapshots: Row[];
  recruit_external_player_links: Row[];
  // Cross-module read used by ScoutIntelligenceService.getPlayerStatistics
  perf_metric_observations: Row[];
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
  "squad_players",
  "hr_staff",
  "fixt_fixtures",
  "recruit_scout_accounts",
  "recruit_approvals",
  "recruit_due_diligence",
  "recruit_medical_requests",
  "recruit_meetings",
  "recruit_reports",
  "recruit_scouting_assignments",
  "recruit_scouting_reports",
  "recruit_shortlists",
  "recruit_targets",
  "recruit_trials",
  "recruit_audit_logs",
  "recruit_event_outbox",
  "recruit_scout_evaluation_templates",
  "recruit_scout_evaluation_attributes",
  "recruit_scout_report_attribute_ratings",
  "recruit_scout_video_assets",
  "recruit_scout_video_observations",
  "recruit_scout_video_clips",
  "recruit_external_player_cache",
  "recruit_player_statistics_snapshots",
  "recruit_external_player_links",
  "perf_metric_observations",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  squad_players: { status: "active" },
  hr_staff: {},
  fixt_fixtures: {},
  recruit_scout_accounts: {},
  recruit_approvals: {
    status: "pending",
  },
  recruit_due_diligence: {
    status: "open",
  },
  recruit_medical_requests: {
    status: "requested",
  },
  recruit_meetings: {
    status: "scheduled",
  },
  recruit_reports: {
    status: "requested",
  },
  recruit_scouting_assignments: {
    status: "assigned",
  },
  recruit_scouting_reports: {
    status: "draft",
    evaluation_complete: false,
  },
  recruit_shortlists: {
    status: "open",
  },
  recruit_targets: {
    status: "discovered",
    squad_player_id: null,
  },
  recruit_trials: {
    status: "planned",
  },
  recruit_audit_logs: {
  },
  recruit_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  recruit_scout_evaluation_templates: {
    version: 1,
    is_active: false,
    is_system: false,
  },
  recruit_scout_evaluation_attributes: {},
  recruit_scout_report_attribute_ratings: {},
  recruit_scout_video_assets: {
    video_source: "external_link",
  },
  recruit_scout_video_observations: {
    assessment: "neutral",
    tags: [],
  },
  recruit_scout_video_clips: {},
  recruit_external_player_cache: {},
  recruit_player_statistics_snapshots: {},
  recruit_external_player_links: {},
  perf_metric_observations: {},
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
    squad_players: [],
    hr_staff: [],
    fixt_fixtures: [],
    recruit_scout_accounts: [],
    recruit_approvals: [],
    recruit_due_diligence: [],
    recruit_medical_requests: [],
    recruit_meetings: [],
    recruit_reports: [],
    recruit_scouting_assignments: [],
    recruit_scouting_reports: [],
    recruit_shortlists: [],
    recruit_targets: [],
    recruit_trials: [],
    recruit_audit_logs: [],
    recruit_event_outbox: [],
    recruit_scout_evaluation_templates: [],
    recruit_scout_evaluation_attributes: [],
    recruit_scout_report_attribute_ratings: [],
    recruit_scout_video_assets: [],
    recruit_scout_video_observations: [],
    recruit_scout_video_clips: [],
    recruit_external_player_cache: [],
    recruit_player_statistics_snapshots: [],
    recruit_external_player_links: [],
    perf_metric_observations: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.recruit_event_outbox;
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

    if (sql.startsWith("INSERT INTO ")) return this.insert(sql, params);
    if (sql.startsWith("UPDATE ")) return this.update(sql, params);
    if (sql.startsWith("DELETE FROM ")) return this.remove(sql, params);
    if (sql.startsWith("SELECT ")) return this.select(sql, params);

    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ---------------------------------------------------------- insert --

  private insert(sql: string, params: unknown[]) {
    const match = sql.match(
      /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\)(?: ON CONFLICT (.+?))?(?: RETURNING .+)?$/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad INSERT: ${sql}`);
    }

    const table = match[1] as TableName;
    const columns = match[2]!.split(",").map((c) => c.trim());
    const valuesPart = match[3]!;
    const conflictPart = match[4];
    const hasReturning = / RETURNING /.test(sql);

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
      id: nextId(table.replace("recruit_", "").replace("perf_", "perf-")),
      created_at: now(),
      updated_at: now(),
      ...INSERT_DEFAULTS[table],
    };

    columns.forEach((col, index) => {
      const expr = exprs[index] ?? "";
      const value = this.evalValueExpr(expr, params);
      // jsonb columns arrive as JSON strings; parse them back so
      // repositories see the same shapes a real driver returns.
      if (
        typeof value === "string" &&
        ["normalized", "raw", "payload"].includes(col) &&
        (value.startsWith("{") || value.startsWith("["))
      ) {
        try {
          row[col] = JSON.parse(value);
        } catch {
          row[col] = value;
        }
      } else {
        row[col] = value;
      }
    });

    // ON CONFLICT (cols) DO NOTHING | DO UPDATE SET ...
    if (conflictPart) {
      const conflictCols = conflictPart
        .match(/\(([^)]+)\)/)?.[1]
        ?.split(",")
        .map((c) => c.trim()) ?? [];
      const existing = rows.find((r) =>
        conflictCols.every((c) => (r[c] ?? null) === (row[c] ?? null)),
      );
      if (existing) {
        if (/DO NOTHING/.test(conflictPart)) {
          return this.ok([], 0);
        }
        if (/DO UPDATE/.test(conflictPart)) {
          for (const m of conflictPart.matchAll(
            /(\w+) = EXCLUDED\.\w+/g,
          )) {
            existing[m[1]!] = row[m[1]!];
          }
          for (const m of conflictPart.matchAll(
            /(\w+) = (now\(\)|true|false|'[^']*')/g,
          )) {
            existing[m[1]!] = this.evalLiteral(m[2]!);
          }
          existing.updated_at = now();
          return this.ok(hasReturning ? [{ ...existing }] : [], 1);
        }
      }
    }

    rows.push(row);
    return this.ok(hasReturning ? [{ ...row }] : [], 1);
  }

  /** Evaluate one VALUES expression: $n param, literal, COALESCE, now(). */
  private evalValueExpr(expr: string, params: unknown[]): unknown {
    const paramMatch = expr.match(/^\$(\d+)/);
    if (paramMatch) {
      return params[Number(paramMatch[1]) - 1] ?? null;
    }
    // COALESCE($n, 'default') -> param or literal default.
    const coalesce = expr.match(/COALESCE\(\$(\d+),\s*'([^']*)'\)/);
    if (coalesce) {
      const paramValue = params[Number(coalesce[1]) - 1];
      return paramValue ?? coalesce[2];
    }
    return this.evalLiteral(expr);
  }

  private evalLiteral(expr: string): unknown {
    const trimmed = expr.trim();
    if (trimmed === "NULL" || trimmed === "null") return null;
    if (trimmed === "true") return true;
    if (trimmed === "false") return false;
    if (trimmed === "now()") return now();
    const literal = trimmed.match(/^'([^']*)'$/);
    if (literal) return literal[1];
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
    return null;
  }

  // ----------------------------------------------------------- update --

  private update(sql: string, params: unknown[]) {
    const match = sql.match(
      /^UPDATE (\w+) SET (.+) WHERE club_id = \$(\d+) AND id = \$(\d+) RETURNING .+/,
    );
    if (match) {
      const table = match[1] as TableName;
      const setPart = match[2]!;
      const clubId = params[Number(match[3]) - 1];
      const id = params[Number(match[4]) - 1];

      const row = this.tables[table].find(
        (r) => r.club_id === clubId && r.id === id,
      );
      if (!row) return this.ok([], 0);

      this.applySet(row, setPart, params);
      row.updated_at = now();
      return this.ok([{ ...row }]);
    }

    // Generic UPDATE ... SET ... WHERE <conditions> [RETURNING]
    const generic = sql.match(
      /^UPDATE (\w+) SET (.+?) WHERE (.+?)(?: RETURNING .+)?$/,
    );
    if (!generic) {
      throw new Error(`FakeSqlClient: bad UPDATE: ${sql}`);
    }
    const table = generic[1] as TableName;
    const setPart = generic[2]!;
    const where = generic[3]!;
    const hasReturning = / RETURNING /.test(sql);

    const rows = this.tables[table].filter((row) =>
      this.filterRows(table, where, params).includes(row),
    );
    for (const row of rows) {
      this.applySet(row, setPart, params);
      row.updated_at = now();
    }
    return this.ok(
      hasReturning ? rows.map((r) => ({ ...r })) : [],
      rows.length,
    );
  }

  private applySet(row: Row, setPart: string, params: unknown[]) {
    // Parameterised assignments: col = $n (optionally ::type cast).
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::\w+)?/g)) {
      row[m[1]!] = params[Number(m[2]) - 1];
    }
    // Literal assignments: col = true | false | now() | 'text'.
    for (const m of setPart.matchAll(
      /(\w+) = (now\(\)|true|false|'[^']*')/g,
    )) {
      row[m[1]!] = this.evalLiteral(m[2]!);
    }
  }

  // ---------------------------------------------------------- delete --

  private remove(sql: string, params: unknown[]) {
    const match = sql.match(
      /^DELETE FROM (\w+) WHERE (.+?)(?: RETURNING .+)?$/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad DELETE: ${sql}`);
    }
    const table = match[1] as TableName;
    const where = match[2]!;
    const hasReturning = / RETURNING /.test(sql);

    const doomed = new Set(
      this.filterRows(table, where, params),
    );
    const rows = this.tables[table];
    const deleted = rows.filter((r) => doomed.has(r));
    this.tables[table] = rows.filter((r) => !doomed.has(r));
    return this.ok(hasReturning ? deleted.map((r) => ({ ...r })) : [], deleted.length);
  }

  // ------------------------------------------------------------ select --

  private select(sql: string, params: unknown[]) {
    // Generic LEFT JOIN strip for name-enrichment selects
    // (player_name, target_name, scout_name, ...): the fake has
    // no joined tables, so drop join clauses and extra select
    // columns. WHERE clauses only reference the base-table alias.
    if (/SELECT \w+\.\*,/.test(sql) && sql.includes(" LEFT JOIN ")) {
      sql = sql
        .replace(/SELECT (\w+)\.\*,[\s\S]*?\bFROM\b/, "SELECT $1.* FROM")
        .replace(
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=?\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
    }

    // Aggregate: MAX(version)+1 for template versioning.
    if (sql.includes("COALESCE(MAX(")) {
      const tableMatch = sql.match(/FROM (\w+)/);
      const table = (tableMatch?.[1] ?? "") as TableName;
      const whereMatch = sql.match(/WHERE (.+?) ORDER BY|WHERE (.+)$/);
      const where = whereMatch?.[1] ?? whereMatch?.[2] ?? "";
      const rows = this.filterRows(table, where, params);
      const colMatch = sql.match(/MAX\((\w+)\)/);
      const col = colMatch?.[1] ?? "version";
      const max = rows.reduce((acc, r) => {
        const v = Number(r[col] ?? 0);
        return Number.isFinite(v) && v > acc ? v : acc;
      }, 0);
      return this.ok([{ next: max + 1 }]);
    }

    // GPS performance rollup for ScoutIntelligenceService:
    // latest value per metric over perf_metric_observations.
    if (
      sql.includes("FROM perf_metric_observations") &&
      sql.includes("GROUP BY metric_key")
    ) {
      const targetId = params[1];
      const playerId = params[2];
      const groups = new Map<string, Row[]>();
      for (const row of this.tables.perf_metric_observations) {
        if (row.club_id !== params[0]) continue;
        const matches =
          row.target_id === targetId ||
          (playerId != null && row.player_id === playerId);
        if (!matches) continue;
        const key = `${row.metric_key}::${row.metric_unit ?? ""}`;
        const list = groups.get(key) ?? [];
        list.push(row);
        groups.set(key, list);
      }
      const out = [...groups.entries()].map(([key, list]) => {
        const [metric_key, metric_unit] = key.split("::");
        const sorted = [...list].sort((a, b) =>
          String(b.session_date).localeCompare(String(a.session_date)),
        );
        const sessions = new Set(
          list.map((r) =>
            String(r.external_session_id ?? r.id ?? ""),
          ),
        );
        return {
          metric_key,
          metric_unit: metric_unit || null,
          metric_value: sorted[0]!.metric_value,
          session_date: sorted[0]!.session_date,
          sessions: String(sessions.size),
        };
      });
      out.sort((a, b) => String(a.metric_key).localeCompare(String(b.metric_key)));
      return this.ok(out);
    }

    // COUNT queries
    const countMatch = sql.match(
      /^SELECT COUNT\(\*\)::text AS count FROM (\w+)(?: (\w+))? WHERE (.+)$/,
    );
    if (countMatch) {
      const table = countMatch[1] as TableName;
      const rows = this.filterRows(table, countMatch[3]!, params);
      return this.ok([{ count: String(rows.length) }]);
    }

    // Paged list queries:
    //   SELECT [alias].* FROM t [alias] WHERE ... ORDER BY ... LIMIT $n OFFSET $m
    const listMatch = sql.match(
      /^SELECT (?:\w+\.)?\* FROM (\w+)(?: \w+)? WHERE (.+?) ORDER BY .+ LIMIT \$(\d+) OFFSET \$(\d+)$/,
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

    // Aliased single-row selects produced by the JOIN strip:
    // SELECT r.* FROM recruit_<t> r WHERE r.club_id = $1 AND r.id = $2
    const aliasSimple = sql.match(
      /^SELECT \w+\.\* FROM (\w+) \w+ WHERE (.+)$/,
    );
    if (aliasSimple) {
      const table = aliasSimple[1] as TableName;
      const rows = this.filterRows(table, aliasSimple[2]!, params);
      return this.ok(this.applyOrder(sql, rows).map((r) => ({ ...r })));
    }

    // Generic selects with explicit column lists or plain *:
    // SELECT id FROM t WHERE ... / SELECT * FROM t WHERE ... [ORDER BY] [LIMIT]
    const simple = sql.match(
      /^SELECT [\w.,\s*]+? FROM (\w+)(?: \w+)? WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT (?:\$\d+|\d+))?$/,
    );
    if (simple) {
      const table = simple[1] as TableName;
      const limitMatch = sql.match(/LIMIT \$(\d+)/);
      const rows = this.filterRows(table, simple[2]!, params);
      const ordered = this.applyOrder(sql, rows);
      if (limitMatch) {
        const limit = Number(params[Number(limitMatch[1]) - 1]);
        return this.ok(ordered.slice(0, limit).map((r) => ({ ...r })));
      }
      const literalLimit = sql.match(/LIMIT (\d+)/);
      if (literalLimit) {
        return this.ok(
          ordered.slice(0, Number(literalLimit[1])).map((r) => ({ ...r })),
        );
      }
      return this.ok(ordered.map((r) => ({ ...r })));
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
   * Evaluate the WHERE fragments the ctr repositories emit:
   * `col = $n`, `alias.col = $n`, joined by AND.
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
    // Parenthesised OR group, e.g. the report-visibility clause
    // `(r.status = 'submitted' OR r.author_id = $2)`.
    const grouped = cond.match(/^\((.+)\)$/);
    if (grouped) {
      return grouped[1]!
        .split(/\s+OR\s+/i)
        .some((part) => this.evalCondition(row, part.trim(), params));
    }

    // col = ANY($n::type[]) / col = ANY($n)
    let m = cond.match(/^(?:\w+\.)?(\w+) = ANY\(\$(\d+)/i);
    if (m) {
      const list = params[Number(m[2]) - 1];
      return Array.isArray(list) && list.includes(row[m[1]!]);
    }

    // col IS NOT DISTINCT FROM $n
    m = cond.match(/^(?:\w+\.)?(\w+) IS NOT DISTINCT FROM \$(\d+)$/i);
    if (m) {
      return (row[m[1]!] ?? null) === (params[Number(m[2]) - 1] ?? null);
    }

    // col > now() / col <= now() etc (expiry checks)
    m = cond.match(
      /^(?:\w+\.)?(\w+)\s*(>=|<=|>|<)\s*now\(\)$/i,
    );
    if (m) {
      const left = String(row[m[1]!] ?? "");
      const right = now();
      switch (m[2]) {
        case ">=": return left >= right;
        case "<=": return left <= right;
        case ">": return left > right;
        default: return left < right;
      }
    }

    // col ILIKE $n
    m = cond.match(/^(?:\w+\.)?(\w+) ILIKE \$(\d+)$/i);
    if (m) {
      const needle = String(params[Number(m[2]) - 1] ?? "")
        .replaceAll("%", "")
        .toLowerCase();
      return String(row[m[1]!] ?? "").toLowerCase().includes(needle);
    }

    // col >= $n / col <= $n
    m = cond.match(/^(?:\w+\.)?(\w+)\s*(>=|<=)\s*\$(\d+)$/i);
    if (m) {
      const left = String(row[m[1]!] ?? "");
      const right = String(params[Number(m[3]) - 1] ?? "");
      return m[2] === ">=" ? left >= right : left <= right;
    }

    // col = 'literal'
    m = cond.match(/^(?:\w+\.)?(\w+) = '([^']*)'$/i);
    if (m) {
      return row[m[1]!] === m[2];
    }

    // col = true | col = false
    m = cond.match(/^(?:\w+\.)?(\w+) = (true|false)$/i);
    if (m) {
      return row[m[1]!] === (m[2]!.toLowerCase() === "true");
    }

    // col = $n
    m = cond.match(/^(?:\w+\.)?(\w+) = \$(\d+)$/i);
    if (m) {
      return row[m[1]!] === params[Number(m[2]) - 1];
    }

    // col <> $n
    m = cond.match(/^(?:\w+\.)?(\w+) <> \$(\d+)$/i);
    if (m) {
      return row[m[1]!] !== params[Number(m[2]) - 1];
    }

    throw new Error(`FakeSqlClient: unsupported condition: ${cond}`);
  }
}

// Referenced so tree-shaken builds keep the table list honest.
void tableFor;
