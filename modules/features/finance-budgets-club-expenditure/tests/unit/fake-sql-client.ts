import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for finance-budgets-club-expenditure
 * unit tests. It recognises the SQL statements emitted by the
 * fin_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  fin_budget_lines: Row[];
  fin_budgets: Row[];
  fin_expenditures: Row[];
  fin_expense_reports: Row[];
  fin_expense_reimbursements: Row[];
  fin_financial_reports: Row[];
  fin_fine_fund_ledger: Row[];
  fin_invoices: Row[];
  fin_payments: Row[];
  fin_purchase_requests: Row[];
  fin_suppliers: Row[];
  fin_audit_logs: Row[];
  fin_event_outbox: Row[];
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
  "fin_budget_lines",
  "fin_budgets",
  "fin_expenditures",
  "fin_expense_reports",
  "fin_expense_reimbursements",
  "fin_financial_reports",
  "fin_fine_fund_ledger",
  "fin_invoices",
  "fin_payments",
  "fin_purchase_requests",
  "fin_suppliers",
  "fin_audit_logs",
  "fin_event_outbox",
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
  fin_budget_lines: {
  },
  fin_budgets: {
    status: "draft",
  },
  fin_expenditures: {
  },
  fin_expense_reports: {
    status: "draft",
  },
  fin_expense_reimbursements: {
    status: "recorded",
  },
  fin_financial_reports: {
    status: "requested",
  },
  fin_fine_fund_ledger: {
  },
  fin_invoices: {
    status: "received",
  },
  fin_payments: {
    status: "recorded",
  },
  fin_purchase_requests: {
    status: "submitted",
  },
  fin_suppliers: {
    status: "active",
  },
  fin_audit_logs: {
  },
  fin_event_outbox: {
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
    fin_budget_lines: [],
    fin_budgets: [],
    fin_expenditures: [],
    fin_expense_reports: [],
    fin_expense_reimbursements: [],
    fin_financial_reports: [],
    fin_fine_fund_ledger: [],
    fin_invoices: [],
    fin_payments: [],
    fin_purchase_requests: [],
    fin_suppliers: [],
    fin_audit_logs: [],
    fin_event_outbox: [],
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

  /**
   * Optional canned-result stubs for the financial report
   * generator's aggregate queries, which the in-memory fake does
   * not model. Each entry matches a substring of the normalised
   * SQL and short-circuits dispatch with the supplied rows.
   */
  private readonly selectStubs: { match: string; rows: Row[] }[] = [];

  stubSelect(match: string, rows: Row[]): void {
    this.selectStubs.push({ match, rows });
  }

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.fin_event_outbox;
  }

  async query<TRow = Row>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<TRow>> {
    this.statements.push({ text, params });
    const sql = text.replace(/\s+/g, " ").trim();

    const stub = this.selectStubs.find((s) => sql.includes(s.match));
    if (stub) {
      return {
        rows: stub.rows.map((r) => ({ ...r })) as TRow[],
        rowCount: stub.rows.length,
      };
    }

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
      id: nextId(table.replace("fin_", "")),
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
    // (budget_name, requester_name, supplier_name): the fake has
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

    // Row-locking reads (SELECT ... FOR UPDATE) behave identically
    // to plain reads for the in-memory fake.
    sql = sql.replace(/\s+FOR UPDATE$/i, "");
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

    // Budget spend rollup emitted by BudgetsRepository.spentTotals:
    // SELECT budget_id, COALESCE(SUM(amount), 0)::text AS total
    // FROM fin_expenditures WHERE club_id = $1 AND budget_id = ANY($2::uuid[])
    // GROUP BY budget_id
    const spendMatch = sql.match(
      /^SELECT budget_id, COALESCE\(SUM\(amount\), 0\)::text AS total FROM fin_expenditures WHERE club_id = \$(\d+) AND budget_id = ANY\(\$(\d+)::uuid\[\]\) GROUP BY budget_id$/,
    );
    if (spendMatch) {
      const clubId = params[Number(spendMatch[1]) - 1];
      const ids = (params[Number(spendMatch[2]) - 1] ?? []) as string[];
      const totals = new Map<string, number>();
      for (const e of this.tables.fin_expenditures) {
        if (e.club_id !== clubId || !ids.includes(String(e.budget_id))) {
          continue;
        }
        const key = String(e.budget_id);
        totals.set(key, (totals.get(key) ?? 0) + Number(e.amount ?? 0));
      }
      return this.ok(
        [...totals.entries()].map(([budget_id, total]) => ({
          budget_id,
          total: String(total),
        })),
      );
    }

    // Budget-line spend rollup emitted by
    // BudgetLinesRepository.spentTotalsByLine:
    // SELECT budget_line_id, COALESCE(SUM(amount), 0)::text AS total
    // FROM fin_expenditures WHERE club_id = $1 AND
    // budget_line_id = ANY($2::uuid[]) GROUP BY budget_line_id
    const lineSpendMatch = sql.match(
      /^SELECT\s+budget_line_id,\s+COALESCE\(SUM\(amount\), 0\)::text AS total\s+FROM fin_expenditures\s+WHERE club_id = \$(\d+)\s+AND budget_line_id = ANY\(\$(\d+)::uuid\[\]\)\s+GROUP BY budget_line_id$/,
    );
    if (lineSpendMatch) {
      const clubId = params[Number(lineSpendMatch[1]) - 1];
      const ids = (params[Number(lineSpendMatch[2]) - 1] ?? []) as string[];
      const totals = new Map<string, number>();
      for (const e of this.tables.fin_expenditures) {
        if (
          e.club_id !== clubId ||
          !ids.includes(String(e.budget_line_id))
        ) {
          continue;
        }
        const key = String(e.budget_line_id);
        totals.set(key, (totals.get(key) ?? 0) + Number(e.amount ?? 0));
      }
      return this.ok(
        [...totals.entries()].map(([budget_line_id, total]) => ({
          budget_line_id,
          total: String(total),
        })),
      );
    }

    // Payments recorded total: SELECT COALESCE(SUM(amount), 0)::text
    // AS total FROM fin_payments WHERE club_id = $1 AND
    // invoice_id = $2 AND status = 'recorded'
    const paymentTotalMatch = sql.match(
      /^SELECT COALESCE\(SUM\(amount\), 0\)::text AS total FROM fin_payments WHERE (.+)$/,
    );
    if (paymentTotalMatch) {
      const rows = this.filterRows(
        "fin_payments",
        paymentTotalMatch[1]!,
        params,
      );
      const total = rows.reduce((sum, r) => sum + Number(r.amount ?? 0), 0);
      return this.ok([{ total: String(total) }]);
    }

    // Payments recorded currencies: SELECT DISTINCT currency FROM
    // fin_payments WHERE club_id = $1 AND invoice_id = $2 AND
    // status = 'recorded' AND currency IS NOT NULL
    const paymentCurrenciesMatch = sql.match(
      /^SELECT DISTINCT currency FROM fin_payments WHERE (.+)$/,
    );
    if (paymentCurrenciesMatch) {
      let rows = this.filterRows(
        "fin_payments",
        paymentCurrenciesMatch[1]!,
        params,
      );
      rows = rows.filter((r) => r.currency != null);
      const currencies = [...new Set(rows.map((r) => String(r.currency)))];
      return this.ok(currencies.map((currency) => ({ currency })));
    }

    // Reimbursement history: SELECT * FROM fin_expense_reimbursements
    // WHERE club_id = $1 AND expense_report_id = $2 AND status = 'recorded'
    // ORDER BY ... LIMIT $3 OFFSET $4
    const reimbListMatch = sql.match(
      /^SELECT \* FROM fin_expense_reimbursements WHERE (.+?) ORDER BY .+ LIMIT \$(\d+) OFFSET \$(\d+)$/,
    );
    if (reimbListMatch) {
      const limit = Number(params[Number(reimbListMatch[2]) - 1]);
      const offset = Number(params[Number(reimbListMatch[3]) - 1]);
      let rows = this.filterRows(
        "fin_expense_reimbursements",
        reimbListMatch[1]!,
        params,
      );
      rows = this.applyOrder(sql, rows);
      rows = rows.slice(offset, offset + limit);
      return this.ok(rows.map((r) => ({ ...r })));
    }

    // recordedTotal: SELECT COALESCE(SUM(amount), 0)::text AS total
    // FROM fin_expense_reimbursements WHERE club_id = $1 AND
    // expense_report_id = $2 AND status = 'recorded'
    const reimbTotalMatch = sql.match(
      /^SELECT COALESCE\(SUM\(amount\), 0\)::text AS total FROM fin_expense_reimbursements WHERE (.+)$/,
    );
    if (reimbTotalMatch) {
      const rows = this.filterRows(
        "fin_expense_reimbursements",
        reimbTotalMatch[1]!,
        params,
      );
      const total = rows.reduce((sum, r) => sum + Number(r.amount ?? 0), 0);
      return this.ok([{ total: String(total) }]);
    }

    // Aliased single-row selects produced by the JOIN strip:
    // SELECT r.* FROM fin_<t> r WHERE r.club_id = $1 AND r.id = $2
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

    // col IS [NOT] NULL
    m = cond.match(/^(?:\w+\.)?(\w+) IS (NOT )?NULL$/i);
    if (m) {
      const isNull = row[m[1]!] === null || row[m[1]!] === undefined;
      return m[2] ? !isNull : isNull;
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
