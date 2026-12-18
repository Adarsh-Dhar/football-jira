import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for squad-player-coordination unit
 * tests. It recognises the SQL statements emitted by the
 * squad_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  squad_players: Row[];
  squad_squads: Row[];
  squad_memberships: Row[];
  squad_availability: Row[];
  squad_selections: Row[];
  squad_onboarding_tasks: Row[];
  squad_calendars: Row[];
  squad_emergency_contacts: Row[];
  squad_audit_logs: Row[];
  squad_event_outbox: Row[];
  squad_reference_data: Row[];
  processed_events: Row[];
  // Read-only sources consulted by the shared eligibility engine.
  elig_suspensions: Row[];
  injury_injuries: Row[];
  injury_clearances: Row[];
  fixt_fixtures: Row[];
  fixt_competitions: Row[];
  comp_competition_rules: Row[];
  ctr_registrations: Row[];
  ctr_contracts: Row[];
  ctr_work_permits: Row[];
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
  "squad_squads",
  "squad_memberships",
  "squad_availability",
  "squad_selections",
  "squad_onboarding_tasks",
  "squad_calendars",
  "squad_emergency_contacts",
  "squad_audit_logs",
  "squad_event_outbox",
  "squad_reference_data",
  "processed_events",
  "elig_suspensions",
  "injury_injuries",
  "injury_clearances",
  "fixt_fixtures",
  "fixt_competitions",
  "comp_competition_rules",
  "ctr_registrations",
  "ctr_contracts",
  "ctr_work_permits",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  squad_players: { status: "active", squad_number: null, position: null, date_of_birth: null, nationality: null },
  squad_squads: { squad_type: null, status: "active" },
  squad_memberships: { joined_on: null, depth_order: 0, status: "active" },
  squad_availability: { effective_from: null, status: "current" },
  squad_selections: { selection_type: null, status: "proposed" },
  squad_onboarding_tasks: { status: "open" },
  squad_calendars: { starts_at: null },
  squad_emergency_contacts: { relationship: null, phone: null },
  squad_audit_logs: {},
  squad_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  squad_reference_data: { club_id: null, active: true, sort_order: 0 },
  processed_events: {},
  elig_suspensions: { status: "active" },
  injury_injuries: { status: "reported" },
  injury_clearances: {},
  fixt_fixtures: { status: "scheduled" },
  fixt_competitions: { status: "active" },
  comp_competition_rules: { status: "active" },
  ctr_registrations: { status: "pending" },
  ctr_contracts: { status: "draft" },
  ctr_work_permits: { status: "pending" },
};

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    squad_players: [],
    squad_squads: [],
    squad_memberships: [],
    squad_availability: [],
    squad_selections: [],
    squad_onboarding_tasks: [],
    squad_calendars: [],
    squad_emergency_contacts: [],
    squad_audit_logs: [],
    squad_event_outbox: [],
    squad_reference_data: [],
    processed_events: [],
    elig_suspensions: [],
    injury_injuries: [],
    injury_clearances: [],
    fixt_fixtures: [],
    fixt_competitions: [],
    comp_competition_rules: [],
    ctr_registrations: [],
    ctr_contracts: [],
    ctr_work_permits: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.squad_event_outbox;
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
    // Per-player eligibility advisory lock (no rows, just a lock).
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
      /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\)(?: ON CONFLICT .+)? RETURNING .+/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad INSERT: ${sql}`);
    }

    const table = match[1] as TableName;
    const columns = match[2]!.split(",").map((c) => c.trim());
    const valuesPart = match[3]!;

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

    // ON CONFLICT DO NOTHING: dedupe on the natural key when the
    // table defines one (processed_events uses consumer+event_id).
    const onConflict = /ON CONFLICT/.test(sql);

    const rows = this.tables[table];
    const row: Row = {
      id: nextId(table.replace("squad_", "")),
      created_at: now(),
      updated_at: now(),
      ...INSERT_DEFAULTS[table],
    };

    columns.forEach((col, index) => {
      const expr = exprs[index] ?? "";
      let value: unknown = null;
      const paramMatch = expr.match(/^\$(\d+)/);
      if (paramMatch) {
        value = params[Number(paramMatch[1]) - 1] ?? null;
      } else {
        const literal = expr.match(/^'([^']*)'$/);
        if (literal) value = literal[1];
        else if (/^now\(\)$/i.test(expr)) value = now();
        else if (/^CURRENT_DATE$/i.test(expr)) value = now().slice(0, 10);
      }
      const coalesce = expr.match(
        /COALESCE\(\$(\d+)(?:::\w+)?\s*,\s*(?:'([^']*)'|(CURRENT_DATE|now\(\))|(\d+))/i,
      );
      if (coalesce) {
        const paramValue = params[Number(coalesce[1]) - 1];
        if (paramValue !== null && paramValue !== undefined) {
          value = paramValue;
        } else if (coalesce[3] && /CURRENT_DATE/i.test(coalesce[3])) {
          value = now().slice(0, 10);
        } else if (coalesce[3] && /now\(\)/i.test(coalesce[3])) {
          value = now();
        } else if (coalesce[4] !== undefined) {
          value = Number(coalesce[4]);
        } else {
          value = coalesce[2] ?? null;
        }
      }
      row[col] = value;
    });

    if (onConflict && table === "processed_events") {
      const duplicate = rows.some(
        (r) =>
          r.consumer === row.consumer && r.event_id === row.event_id,
      );
      if (duplicate) {
        return this.ok([], 0);
      }
    }

    rows.push(row);
    return this.ok([{ ...row }]);
  }

  // ----------------------------------------------------------- update --

  private update(sql: string, params: unknown[]) {
    const match = sql.match(
      /^UPDATE (\w+) SET (.+) WHERE (.+) RETURNING .+/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad UPDATE: ${sql}`);
    }

    const table = match[1] as TableName;
    const setPart = match[2]!;
    const wherePart = match[3]!;

    const matched = this.filterRows(table, wherePart, params);
    const updated: Row[] = [];

    for (const row of matched) {
      // SET assignments: `col = $n`, `col = $n::date`,
      // `col = $n::timestamptz`, `col = 'literal'`, `col = now()`.
      for (const assign of setPart.split(",")) {
        const m = assign.trim().match(
          /^(\w+)\s*=\s*(.+)$/,
        );
        if (!m) continue;
        const col = m[1]!;
        const expr = m[2]!.trim();
        const paramRef = expr.match(/^\$(\d+)/);
        if (paramRef) {
          row[col] = params[Number(paramRef[1]) - 1];
        } else {
          const literal = expr.match(/^'([^']*)'$/);
          if (literal) {
            row[col] = literal[1];
          } else if (/^now\(\)$/i.test(expr)) {
            row[col] = now();
          }
        }
      }
      row.updated_at = now();
      updated.push({ ...row });
    }

    return this.ok(updated, updated.length);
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

    // Squad selections joined to player + fixture names
    // (SELECTION_SELECT in selection.repository.ts). Emulates the
    // LEFT JOINs for both the paged list and single-record shapes.
    if (
      sql.includes("FROM squad_selections s") &&
      sql.includes("LEFT JOIN squad_players")
    ) {
      const whereMatch = sql.match(/ WHERE (.+?)(?: ORDER BY .+)?$/);
      if (!whereMatch) {
        throw new Error(`FakeSqlClient: selections join missing WHERE: ${sql}`);
      }
      const where = whereMatch[1]!;
      const pageMatch = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);

      let rows = this.filterRows("squad_selections", where, params);
      rows = this.applyOrder(sql, rows);
      if (pageMatch) {
        const limit = Number(params[Number(pageMatch[1]) - 1]);
        const offset = Number(params[Number(pageMatch[2]) - 1]);
        rows = rows.slice(offset, offset + limit);
      }

      return this.ok(
        rows.map((row) => {
          const player = this.tables.squad_players.find(
            (p) => p.club_id === row.club_id && p.id === row.player_id,
          );
          const fixture = this.tables.fixt_fixtures.find(
            (f) => f.club_id === row.club_id && f.id === row.fixture_id,
          );
          const kickoff = fixture?.kickoff_at
            ? ` · ${String(fixture.kickoff_at).slice(0, 10)}`
            : "";
          return {
            ...row,
            player_name: (player?.full_name as string | undefined) ?? null,
            fixture_name: fixture?.opponent
              ? `${fixture.opponent}${kickoff}`
              : null,
          };
        }),
      );
    }

    // LEFT JOIN enrichment (squad_players / squad_squads for display
    // names) on other resources: the fake has no joined tables, so
    // strip join clauses and extra select columns. WHERE clauses
    // only reference the base-table alias, which filterRows
    // already understands. Runs after the selections emulation
    // above, which handles its own joins.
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

    // Single-column projection: SELECT squad_id FROM t WHERE ...
    const projection = sql.match(
      /^SELECT (\w+) FROM (\w+) WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT .+)?$/,
    );
    if (projection && projection[1] !== "*") {
      const col = projection[1]!;
      const table = projection[2] as TableName;
      const rows = this.filterRows(table, projection[3]!, params);
      const ordered = this.applyOrder(sql, rows);
      return this.ok(
        ordered.map((r) => ({ [col]: r[col] })),
      );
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

    // Open injuries with the player's latest clearance status -
    // the shared eligibility engine's injury subquery.
    const injuryMatch = sql.match(
      /^SELECT .+ FROM injury_injuries \w+ WHERE (.+)$/,
    );
    if (injuryMatch) {
      const injuries = this.filterRows(
        "injury_injuries",
        injuryMatch[1]!,
        params,
      );
      return this.ok(
        injuries.map((row) => {
          const clearances = this.tables.injury_clearances
            .filter(
              (c) =>
                c.club_id === row.club_id &&
                c.injury_id === row.id,
            )
            .sort((a, b) =>
              String(b.created_at ?? "").localeCompare(
                String(a.created_at ?? ""),
              ),
            );
          return {
            id: row.id,
            status: row.status,
            clearance_status: clearances[0]?.status ?? null,
          };
        }),
      );
    }

    // Fixture -> competition name resolution (LEFT JOIN shape).
    if (
      sql.includes("FROM fixt_fixtures") &&
      sql.includes("LEFT JOIN fixt_competitions")
    ) {
      const fixture = this.tables.fixt_fixtures.find(
        (row) =>
          row.club_id === params[0] && row.id === params[1],
      );
      if (!fixture) return this.ok([]);
      const competition = this.tables.fixt_competitions.find(
        (row) =>
          row.club_id === fixture.club_id &&
          row.id === fixture.competition_id,
      );
      return this.ok([
        {
          kickoff_at: fixture.kickoff_at ?? null,
          competition_id: fixture.competition_id ?? null,
          name: competition?.name ?? null,
        },
      ]);
    }

    // Generic projection for the shared eligibility sources:
    // SELECT col1, col2::text, ... FROM t [alias] WHERE <conds>.
    // WHERE fragments reuse evalCondition (AND of = $n, = 'lit',
    // <>, >=, <=, ILIKE).
    const generic = sql.match(
      /^SELECT (.+?) FROM (\w+)(?:\s+\w+)?\s+WHERE (.+)$/,
    );
    if (
      generic &&
      generic[2] !== "injury_injuries" &&
      this.tables[generic[2] as TableName]
    ) {
      const columns = parseSelectColumns(generic[1]!);
      const rows = this.filterRows(
        generic[2] as TableName,
        generic[3]!,
        params,
      );
      return this.ok(
        this.applyOrder(sql, rows).map((row) => {
          const out: Row = {};
          for (const col of columns) out[col] = row[col];
          return out;
        }),
      );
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
   * Evaluate the WHERE fragments the squad repositories emit:
   * `col = $n`, `alias.col = $n`, `col <> 'literal'`,
   * `col = 'literal'`, `col >= $n`, `col <= $n`,
   * `col ILIKE $n`, joined by AND.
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

    // col <> 'literal'
    m = cond.match(/^(?:\w+\.)?(\w+)\s*<>\s*'([^']*)'$/i);
    if (m) {
      return row[m[1]!] !== m[2];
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

/**
 * Parse a SELECT list like "status, starts_on::text AS s" into
 * output column names, stripping aliases/table prefixes/casts.
 */
function parseSelectColumns(list: string): string[] {
  return list.split(",").map((part) => {
    const m = part
      .trim()
      .match(/^(?:\w+\.)?(\w+)(?:::\w+)?(?:\s+AS\s+(\w+))?$/i);
    return (m?.[2] ?? m?.[1] ?? part.trim()).toLowerCase();
  });
}
