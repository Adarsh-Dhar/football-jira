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
    if (sql.startsWith("SELECT ")) return this.select(sql, params);

    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ---------------------------------------------------------- insert --

  private insert(sql: string, params: unknown[]) {
    const match = sql.match(
      /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\) RETURNING .+/,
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
      id: nextId(table.replace("recruit_", "")),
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

    // SET assignments look like `col = $n` or `col = $n::<type>`.
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::\w+)?/g)) {
      row[m[1]!] = params[Number(m[2]) - 1];
    }
    row.updated_at = now();
    return this.ok([{ ...row }]);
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
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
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

    // Simple equality lookups
    const simple = sql.match(
      /^SELECT \* FROM (\w+) WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT \d+)?$/,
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

    // col ILIKE $n
    let m = cond.match(/^(?:\w+\.)?(\w+) ILIKE \$(\d+)$/i);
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
