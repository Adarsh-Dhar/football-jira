import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for contracts-transfers-registration
 * unit tests. It recognises the SQL statements emitted by the
 * ctr_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  ctr_contracts: Row[];
  ctr_renewals: Row[];
  ctr_loans: Row[];
  ctr_transfers: Row[];
  ctr_registrations: Row[];
  ctr_transfer_windows: Row[];
  ctr_agents: Row[];
  ctr_obligations: Row[];
  ctr_work_permits: Row[];
  ctr_audit_logs: Row[];
  ctr_event_outbox: Row[];
  shared_approvals: Row[];
  shared_approval_policies: Row[];
  shared_approval_steps: Row[];
  shared_approval_decisions: Row[];
  shared_event_outbox: Row[];
  shared_audit_events: Row[];
  shared_notifications: Row[];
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
  "ctr_contracts",
  "ctr_renewals",
  "ctr_loans",
  "ctr_transfers",
  "ctr_registrations",
  "ctr_transfer_windows",
  "ctr_agents",
  "ctr_obligations",
  "ctr_work_permits",
  "ctr_audit_logs",
  "ctr_event_outbox",
  "shared_approvals",
  "shared_approval_policies",
  "shared_approval_steps",
  "shared_approval_decisions",
  "shared_event_outbox",
  "shared_audit_events",
  "shared_notifications",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  ctr_contracts: {
    status: "draft",
    player_id: null,
    starts_on: null,
    expires_on: null,
    document_key: null,
  },
  ctr_renewals: {
    status: "open",
    contract_id: null,
    due_on: null,
  },
  ctr_loans: {
    status: "proposed",
    player_id: null,
    other_club: null,
    starts_on: null,
    ends_on: null,
  },
  ctr_transfers: {
    status: "negotiating",
    player_id: null,
    other_club: null,
    direction: null,
    window_id: null,
  },
  ctr_registrations: {
    status: "pending",
    player_id: null,
    competition: null,
    due_on: null,
  },
  ctr_transfer_windows: {
    status: "upcoming",
    opens_on: null,
    closes_on: null,
  },
  ctr_agents: {
    status: "active",
    agency: null,
    contact: null,
  },
  ctr_obligations: {
    status: "pending",
    contract_id: null,
    obligation_type: null,
    due_on: null,
  },
  ctr_work_permits: {
    status: "pending",
    player_id: null,
    permit_type: null,
    expires_on: null,
  },
  ctr_audit_logs: {},
  ctr_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  shared_approvals: {
    status: "pending",
  },
  shared_approval_policies: {
    active: true,
  },
  shared_approval_steps: {
    status: "pending",
    required_approvals: 1,
  },
  shared_approval_decisions: {
  },
  shared_event_outbox: {
  },
  shared_audit_events: {
  },
  shared_notifications: {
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
    ctr_contracts: [],
    ctr_renewals: [],
    ctr_loans: [],
    ctr_transfers: [],
    ctr_registrations: [],
    ctr_transfer_windows: [],
    ctr_agents: [],
    ctr_obligations: [],
    ctr_work_permits: [],
    ctr_audit_logs: [],
    ctr_event_outbox: [],
    shared_approvals: [],
    shared_approval_policies: [],
    shared_approval_steps: [],
    shared_approval_decisions: [],
    shared_event_outbox: [],
    shared_audit_events: [],
    shared_notifications: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.ctr_event_outbox;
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
    // Per-player/club eligibility advisory locks (no rows, just a lock).
    if (sql.includes("pg_advisory_xact_lock")) {
      return this.ok([{ pg_advisory_xact_lock: null }]);
    }

    if (sql.startsWith("INSERT INTO ")) return this.insert(sql, params);
    if (sql.startsWith("UPDATE ")) return this.update(sql, params);
    if (sql.startsWith("SELECT ")) return this.select(sql, params);

    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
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
      id: nextId(table.replace("ctr_", "")),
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
    if (sql.startsWith("UPDATE shared_approvals ")) {
      return this.updateSharedApprovals(sql, params);
    }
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

  /**
   * resolveDomainApproval: UPDATE shared_approvals SET ... WHERE
   * club_id = $1 AND source_module = $2 AND source_ref = $3 AND
   * status = 'pending' RETURNING id
   */
  private updateSharedApprovals(sql: string, params: unknown[]) {
    const match = sql.match(
      /^UPDATE shared_approvals SET (.+) WHERE club_id = \$(\d+) AND source_module = \$(\d+) AND source_ref = \$(\d+) AND status = 'pending'(?: RETURNING .+)?$/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad shared_approvals UPDATE: ${sql}`);
    }
    const setPart = match[1]!;
    const clubId = params[Number(match[2]) - 1];
    const sourceModule = params[Number(match[3]) - 1];
    const sourceRef = params[Number(match[4]) - 1];

    const rows = this.tables.shared_approvals.filter(
      (r) =>
        r.club_id === clubId &&
        r.source_module === sourceModule &&
        r.source_ref === sourceRef &&
        r.status === "pending",
    );
    for (const row of rows) {
      for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::\w+)?/g)) {
        row[m[1]!] = params[Number(m[2]) - 1];
      }
      const coalesce = setPart.match(/decision_notes = COALESCE\(\$(\d+), decision_notes\)/);
      if (coalesce) {
        row.decision_notes =
          params[Number(coalesce[1]) - 1] ?? row.decision_notes;
      }
      row.updated_at = now();
    }
    return this.ok(rows.map((r) => ({ id: r.id })));
  }

  // ------------------------------------------------------------ select --

  private select(sql: string, params: unknown[]) {
    // Generic LEFT JOIN strip for name-enrichment selects
    // (player_name, contract_name, ...): the fake has no joined
    // tables, so drop join clauses and extra select columns.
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

    // COUNT queries over a LEFT JOIN (player-name enrichment):
    // SELECT COUNT(*)::text AS count FROM ctr_<t> r LEFT JOIN ... WHERE ...
    const joinCountMatch = sql.match(
      /^SELECT COUNT\(\*\)::text AS count FROM (\w+) \w+ LEFT JOIN .+? WHERE (.+)$/,
    );
    if (joinCountMatch) {
      const table = joinCountMatch[1] as TableName;
      const rows = this.filterRows(table, joinCountMatch[2]!, params);
      return this.ok([{ count: String(rows.length) }]);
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
    // SELECT r.* FROM ctr_<t> r WHERE r.club_id = $1 AND r.id = $2
    const aliasSimple = sql.match(
      /^SELECT \w+\.\* FROM (\w+) \w+ WHERE (.+)$/,
    );
    if (aliasSimple) {
      const table = aliasSimple[1] as TableName;
      const rows = this.filterRows(table, aliasSimple[2]!, params);
      return this.ok(this.applyOrder(sql, rows).map((r) => ({ ...r })));
    }

    // Joined player-name selects emitted after the playerName
    // enrichment: SELECT r.*, p.full_name AS player_name
    // FROM ctr_<t> r LEFT JOIN squad_players p ON ...
    // WHERE <conds> [ORDER BY ... LIMIT $n OFFSET $m]
    const joinListMatch = sql.match(
      /^SELECT r\.\*, p\.full_name AS player_name FROM (\w+) r LEFT JOIN squad_players p ON .+? WHERE (.+?) ORDER BY .+ LIMIT \$(\d+) OFFSET \$(\d+)$/,
    );
    if (joinListMatch) {
      const table = joinListMatch[1] as TableName;
      const where = joinListMatch[2]!;
      const limit = Number(params[Number(joinListMatch[3]) - 1]);
      const offset = Number(params[Number(joinListMatch[4]) - 1]);
      let rows = this.filterRows(table, where, params);
      rows = this.applyOrder(sql, rows);
      rows = rows.slice(offset, offset + limit);
      return this.ok(rows.map((r) => ({ ...r, player_name: null })));
    }

    const joinSimpleMatch = sql.match(
      /^SELECT r\.\*, p\.full_name AS player_name FROM (\w+) r LEFT JOIN squad_players p ON .+? WHERE (.+)$/,
    );
    if (joinSimpleMatch) {
      const table = joinSimpleMatch[1] as TableName;
      const rows = this.filterRows(table, joinSimpleMatch[2]!, params);
      const ordered = this.applyOrder(sql, rows);
      return this.ok(
        ordered.map((r) => ({ ...r, player_name: null })),
      );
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

    // Cross-module reference-owner checks (shared/domain-references):
    // SELECT id FROM <owner_table> WHERE club_id = $1 AND id = $2
    // The fake has no owner tables, so treat referenced ids as existing.
    if (/^SELECT id FROM \w+ WHERE club_id = \$1 AND id = \$2$/.test(sql)) {
      return this.ok([{ id: params[1] }]);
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
    // Parenthesised OR groups, e.g. the list-search condition
    // `(r.title ILIKE $n OR p.full_name ILIKE $n)`.
    const orGroup = cond.match(/^\((.+)\)$/);
    if (orGroup && /\bOR\b/i.test(orGroup[1]!)) {
      return orGroup[1]!
        .split(/\s+OR\s+/i)
        .some((sub) => this.evalCondition(row, sub.trim(), params));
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

    throw new Error(`FakeSqlClient: unsupported condition: ${cond}`);
  }
}

// Referenced so tree-shaken builds keep the table list honest.
void tableFor;
