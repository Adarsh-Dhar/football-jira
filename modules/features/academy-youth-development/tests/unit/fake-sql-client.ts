import type {
  QueryResult,
  SqlClient,
} from "../../database/database.types.ts";

/**
 * In-memory SqlClient for unit tests. It recognises the SQL
 * statements emitted by the academy repositories/services and
 * applies them to in-memory tables. Not a general SQL engine -
 * extend the dispatch table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  academy_players: Row[];
  guardians: Row[];
  player_guardians: Row[];
  guardian_consents: Row[];
  guardian_consent_history: Row[];
  academy_teams: Row[];
  team_players: Row[];
  player_transitions: Row[];
  development_plans: Row[];
  development_goals: Row[];
  academy_coaches: Row[];
  coach_team_assignments: Row[];
  academy_reference_data: Row[];
  event_outbox: Row[];
  audit_logs: Row[];
  contracts: Row[];
  safeguarding_cases: Row[];
  safeguarding_actions: Row[];
  safeguarding_reviews: Row[];
  training_sessions: Row[];
  session_coaches: Row[];
  session_participants: Row[];
  attendance_records: Row[];
  development_reviews: Row[];
  assessments: Row[];
  assessment_templates: Row[];
  trials: Row[];
  trial_feedback: Row[];
  registrations: Row[];
  pathways: Row[];
  coach_qualifications: Row[];
  documents: Row[];
  document_verifications: Row[];
  academy_events: Row[];
  event_participants: Row[];
  education_commitments: Row[];
  scholarships: Row[];
  player_placements: Row[];
  fixtures: Row[];
  notifications: Row[];
  integration_sync_records: Row[];
}

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${String(idCounter).padStart(4, "0")}`;
}

function now(): string {
  return new Date().toISOString();
}

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    academy_players: [],
    guardians: [],
    player_guardians: [],
    guardian_consents: [],
    guardian_consent_history: [],
    academy_teams: [],
    team_players: [],
    player_transitions: [],
    development_plans: [],
    development_goals: [],
    academy_coaches: [],
    coach_team_assignments: [],
    academy_reference_data: [],
    event_outbox: [],
    audit_logs: [],
    contracts: [],
    safeguarding_cases: [],
    safeguarding_actions: [],
    safeguarding_reviews: [],
    training_sessions: [],
    session_coaches: [],
    session_participants: [],
    attendance_records: [],
    development_reviews: [],
    assessments: [],
    assessment_templates: [],
    trials: [],
    trial_feedback: [],
    registrations: [],
    pathways: [],
    coach_qualifications: [],
    documents: [],
    document_verifications: [],
    academy_events: [],
    event_participants: [],
    education_commitments: [],
    scholarships: [],
    player_placements: [],
    fixtures: [],
    notifications: [],
    integration_sync_records: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.event_outbox;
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
    // Generic LEFT JOIN strip for name-enrichment selects
    // (player_name, session_name, ...): the fake has no joined
    // tables, so drop join clauses and extra select columns.
    // WHERE clauses only reference the base-table alias.
    if (/SELECT \w+\.\*,/.test(sql) && sql.includes(" LEFT JOIN ")) {
      sql = sql
        .replace(/SELECT (\w+)\.\*,[\s\S]*?\bFROM\b/, "SELECT $1.* FROM")
        .replace(
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
    }

    // Transaction control
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return this.ok();
    if (sql === "SELECT 1") return this.ok([{ "?column?": 1 }]);

    return (
      this.players(sql, params) ??
      this.guardians(sql, params) ??
      this.links(sql, params) ??
      this.consents(sql, params) ??
      this.consentHistory(sql, params) ??
      this.teams(sql, params) ??
      this.teamPlayers(sql, params) ??
      this.transitions(sql, params) ??
      this.development(sql, params) ??
      this.coaches(sql, params) ??
      this.referenceData(sql, params) ??
      this.outbox(sql, params) ??
      this.audit(sql, params) ??
      this.trials(sql, params) ??
      this.generic(sql, params) ??
      this.fail(sql)
    );
  }

  private fail(sql: string): never {
    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ------------------------------------------------ players --

  private players(sql: string, p: unknown[]) {
    const t = this.tables.academy_players;

    if (sql.startsWith("INSERT INTO academy_players")) {
      const row: Row = {
        id: nextId("player"),
        club_id: p[0],
        first_name: p[1],
        last_name: p[2],
        date_of_birth: p[3],
        gender: p[4],
        status: p[5],
        joined_at: now(),
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (sql.startsWith("SELECT * FROM academy_players WHERE club_id = $1 AND id = $2")) {
      return this.ok(t.filter((r) => r.club_id === p[0] && r.id === p[1]));
    }

    if (sql.startsWith("SELECT p.* FROM academy_players p WHERE")) {
      return this.ok(this.filterPlayers(sql, p));
    }

    if (sql.startsWith("SELECT COUNT(*)::text AS count FROM academy_players p WHERE")) {
      const rows = this.filterPlayers(sql, p);
      return this.ok([{ count: String(rows.length) }]);
    }

    if (sql.startsWith("UPDATE academy_players SET status = $3")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      row.status = p[2];
      row.updated_at = now();
      return this.ok([row]);
    }

    if (sql.startsWith("UPDATE academy_players SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      const setPart = sql.slice(
        sql.indexOf("SET ") + 4,
        sql.indexOf(" WHERE "),
      );
      for (const m of setPart.matchAll(/(\w+) = \$(\d+)/g)) {
        // Repository emits snake_case column names already.
        row[m[1]!] = p[Number(m[2]) - 1];
      }
      row.updated_at = now();
      return this.ok([row]);
    }

    return null;
  }

  /** Applies the WHERE fragments PlayerRepository.list emits. */
  private filterPlayers(sql: string, p: unknown[]): Row[] {
    const param = (n: number) => p[n - 1];
    let rows = this.tables.academy_players.filter(
      (r) => r.club_id === p[0],
    );

    let m = sql.match(/p\.status = \$(\d+)/);
    if (m) rows = rows.filter((r) => r.status === param(Number(m[1])));

    m = sql.match(/p\.date_of_birth >= \$(\d+)/);
    if (m)
      rows = rows.filter(
        (r) => String(r.date_of_birth) >= String(param(Number(m[1]))),
      );

    m = sql.match(/p\.date_of_birth <= \$(\d+)/);
    if (m)
      rows = rows.filter(
        (r) => String(r.date_of_birth) <= String(param(Number(m[1]))),
      );

    m = sql.match(/p\.first_name ILIKE \$(\d+)/);
    if (m) {
      const needle = String(param(Number(m[1]))).replaceAll("%", "").toLowerCase();
      rows = rows.filter(
        (r) =>
          String(r.first_name).toLowerCase().includes(needle) ||
          String(r.last_name).toLowerCase().includes(needle),
      );
    }

    m = sql.match(/pg\.guardian_id = \$(\d+)/);
    if (m) {
      const gid = param(Number(m[1]));
      const linked = new Set(
        this.tables.player_guardians
          .filter((l) => l.guardian_id === gid && l.active)
          .map((l) => l.player_id),
      );
      rows = rows.filter((r) => linked.has(r.id));
    }

    m = sql.match(/tp\.team_id = ANY\(\$(\d+)::uuid\[\]\)/);
    if (m) {
      const ids = new Set(param(Number(m[1])) as string[]);
      const member = new Set(
        this.tables.team_players
          .filter((tp) => tp.left_at == null && ids.has(tp.team_id as string))
          .map((tp) => tp.player_id),
      );
      rows = rows.filter((r) => member.has(r.id));
    } else {
      m = sql.match(/tp\.team_id = \$(\d+)/);
      if (m) {
        const tid = param(Number(m[1]));
        const member = new Set(
          this.tables.team_players
            .filter((tp) => tp.left_at == null && tp.team_id === tid)
            .map((tp) => tp.player_id),
        );
        rows = rows.filter((r) => member.has(r.id));
      }
    }

    // ORDER BY last_name, first_name, id
    rows = [...rows].sort((a, b) =>
      String(a.last_name).localeCompare(String(b.last_name)) ||
      String(a.first_name).localeCompare(String(b.first_name)),
    );

    const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
    if (limitM) {
      const limit = Number(param(Number(limitM[1])));
      const offset = Number(param(Number(limitM[2])));
      rows = rows.slice(offset, offset + limit);
    }

    return rows;
  }

  // ------------------------------------------------ guardians --

  private guardians(sql: string, p: unknown[]) {
    const t = this.tables.guardians;

    if (sql.startsWith("INSERT INTO guardians")) {
      const row: Row = {
        id: nextId("guardian"),
        club_id: p[0],
        user_id: p[1],
        first_name: p[2],
        last_name: p[3],
        email: p[4],
        phone: p[5],
        address: null,
        emergency_contact: false,
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith("SELECT * FROM guardians WHERE club_id = $1 AND id = $2")
    ) {
      return this.ok(t.filter((r) => r.club_id === p[0] && r.id === p[1]));
    }

    if (
      sql.startsWith("SELECT * FROM guardians WHERE club_id = $1 AND user_id = $2")
    ) {
      return this.ok(t.filter((r) => r.club_id === p[0] && r.user_id === p[1]));
    }

    if (sql.startsWith("SELECT * FROM guardians WHERE club_id = $1")) {
      let rows = t.filter((r) => r.club_id === p[0]);
      const searchM = sql.match(/ILIKE \$(\d+)/);
      if (searchM) {
        const needle = String(p[Number(searchM[1]) - 1])
          .replaceAll("%", "")
          .toLowerCase();
        rows = rows.filter(
          (r) =>
            String(r.first_name).toLowerCase().includes(needle) ||
            String(r.last_name).toLowerCase().includes(needle) ||
            String(r.email ?? "").toLowerCase().includes(needle),
        );
      }
      rows = [...rows].sort((a, b) =>
        String(a.last_name).localeCompare(String(b.last_name)),
      );
      const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
      if (limitM) {
        const limit = Number(p[Number(limitM[1]) - 1]);
        const offset = Number(p[Number(limitM[2]) - 1]);
        rows = rows.slice(offset, offset + limit);
      }
      return this.ok(rows);
    }

    if (sql.startsWith("SELECT COUNT(*)::text AS count FROM guardians WHERE club_id = $1")) {
      let rows = t.filter((r) => r.club_id === p[0]);
      const searchM = sql.match(/ILIKE \$(\d+)/);
      if (searchM) {
        const needle = String(p[Number(searchM[1]) - 1])
          .replaceAll("%", "")
          .toLowerCase();
        rows = rows.filter(
          (r) =>
            String(r.first_name).toLowerCase().includes(needle) ||
            String(r.last_name).toLowerCase().includes(needle) ||
            String(r.email ?? "").toLowerCase().includes(needle),
        );
      }
      return this.ok([{ count: String(rows.length) }]);
    }

    if (sql.startsWith("UPDATE guardians SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      const setPart = sql.slice(
        sql.indexOf("SET ") + 4,
        sql.indexOf(" WHERE "),
      );
      for (const m of setPart.matchAll(/(\w+) = \$(\d+)/g)) {
        row[m[1]!] = p[Number(m[2]) - 1];
      }
      row.updated_at = now();
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------- links -----

  private links(sql: string, p: unknown[]) {
    const t = this.tables.player_guardians;

    if (sql.startsWith("INSERT INTO player_guardians")) {
      const existing = t.find(
        (r) =>
          r.player_id === p[1] &&
          r.guardian_id === p[2] &&
          r.relationship === p[3],
      );
      if (existing) {
        Object.assign(existing, {
          active: true,
          is_primary: p[4],
          can_collect: p[5],
          can_consent: p[6],
          contact_permissions: JSON.parse(String(p[7])),
          updated_at: now(),
        });
        return this.ok([existing]);
      }
      const row: Row = {
        id: nextId("link"),
        club_id: p[0],
        player_id: p[1],
        guardian_id: p[2],
        relationship: p[3],
        is_primary: p[4],
        can_collect: p[5],
        can_consent: p[6],
        active: true,
        contact_permissions: JSON.parse(String(p[7])),
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith("UPDATE player_guardians SET active = false")
    ) {
      const row = t.find(
        (r) =>
          r.club_id === p[0] &&
          r.player_id === p[1] &&
          r.guardian_id === p[2] &&
          r.active,
      );
      if (!row) return this.ok([], 0);
      row.active = false;
      row.updated_at = now();
      return this.ok([row], 1);
    }

    if (
      sql.startsWith("SELECT * FROM player_guardians WHERE club_id = $1")
    ) {
      let rows = t.filter(
        (r) =>
          r.club_id === p[0] &&
          r.player_id === p[1] &&
          r.guardian_id === p[2],
      );
      if (sql.includes("AND active")) {
        rows = rows.filter((r) => r.active);
      }
      return this.ok(rows.slice(0, 1));
    }

    if (
      sql.startsWith("SELECT player_id FROM player_guardians")
    ) {
      return this.ok(
        t.filter(
          (r) =>
            r.club_id === p[0] &&
            r.guardian_id === p[1] &&
            r.active,
        ).map((r) => ({ player_id: r.player_id })),
      );
    }

    if (sql.includes("row_to_json(pg.*)")) {
      const rows = t
        .filter(
          (r) =>
            r.club_id === p[0] &&
            r.guardian_id === p[1] &&
            r.active,
        )
        .map((link) => {
          const player = this.tables.academy_players.find(
            (pl) => pl.id === link.player_id,
          );
          return {
            link,
            player: player
              ? {
                  id: player.id,
                  first_name: player.first_name,
                  last_name: player.last_name,
                  status: player.status,
                  date_of_birth: player.date_of_birth,
                }
              : null,
          };
        })
        .filter((r) => r.player !== null);
      return this.ok(rows as Row[]);
    }

    if (
      sql.startsWith("UPDATE player_guardians SET contact_permissions") &&
      sql.includes("guardian_id = $2") &&
      !sql.includes("player_id = $2")
    ) {
      const rows = t.filter(
        (r) => r.club_id === p[0] && r.guardian_id === p[1] && r.active,
      );
      for (const r of rows) {
        r.contact_permissions = JSON.parse(String(p[2]));
        r.updated_at = now();
      }
      return this.ok(rows, rows.length);
    }

    if (
      sql.startsWith("UPDATE player_guardians SET contact_permissions")
    ) {
      const row = t.find(
        (r) =>
          r.club_id === p[0] &&
          r.player_id === p[1] &&
          r.guardian_id === p[2] &&
          r.active,
      );
      if (!row) return this.ok([], 0);
      row.contact_permissions = JSON.parse(String(p[3]));
      row.updated_at = now();
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------- consents ---

  private consents(sql: string, p: unknown[]) {
    const t = this.tables.guardian_consents;

    if (sql.startsWith("INSERT INTO guardian_consents")) {
      const row: Row = {
        id: nextId("consent"),
        club_id: p[0],
        player_id: p[1],
        guardian_id: p[2],
        consent_type: p[3],
        status: "pending",
        granted_at: null,
        expires_at: null,
        withdrawn_at: null,
        purpose: p[4],
        version: p[5],
        valid_until: p[6],
        metadata: JSON.parse(String(p[7])),
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith("SELECT * FROM guardian_consents WHERE club_id = $1 AND id = $2")
    ) {
      return this.ok(t.filter((r) => r.club_id === p[0] && r.id === p[1]));
    }

    if (
      sql.startsWith("SELECT * FROM guardian_consents WHERE club_id = $1") &&
      sql.includes("status = 'granted'") &&
      sql.includes("expires_at IS NULL")
    ) {
      // findValidConsent
      let rows = t.filter(
        (r) =>
          r.club_id === p[0] &&
          r.player_id === p[1] &&
          r.consent_type === p[2] &&
          r.status === "granted",
      );
      const ts = Date.now();
      rows = rows.filter((r) => {
        const exp = r.expires_at ? Date.parse(String(r.expires_at)) : null;
        const vu = r.valid_until ? Date.parse(String(r.valid_until)) : null;
        return (
          (exp === null || exp > ts) && (vu === null || vu > ts)
        );
      });
      const purposeM = sql.match(/purpose = \$(\d+)/);
      if (purposeM) {
        rows = rows.filter((r) => r.purpose === p[Number(purposeM[1]) - 1]);
      }
      const versionM = sql.match(/version = \$(\d+)/);
      if (versionM) {
        rows = rows.filter((r) => r.version === p[Number(versionM[1]) - 1]);
      }
      return this.ok(rows.slice(0, 1));
    }

    if (
      sql.startsWith("SELECT * FROM guardian_consents WHERE club_id = $1") &&
      sql.includes("LIMIT")
    ) {
      // list()
      let rows = t.filter((r) => r.club_id === p[0]);
      const conds: [string, number][] = [
        ["player_id", 0],
        ["guardian_id", 0],
        ["consent_type", 0],
        ["status", 0],
      ];
      for (const [col] of conds) {
        const m = sql.match(new RegExp(`${col} = \\$(\\d+)`));
        if (m) {
          const idx = Number(m[1]) - 1;
          rows = rows.filter((r) => r[col] === p[idx]);
        }
      }
      rows = [...rows].sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at)),
      );
      const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
      if (limitM) {
        const limit = Number(p[Number(limitM[1]) - 1]);
        const offset = Number(p[Number(limitM[2]) - 1]);
        rows = rows.slice(offset, offset + limit);
      }
      return this.ok(rows);
    }

    if (
      sql.startsWith("SELECT COUNT(*)::text AS count FROM guardian_consents")
    ) {
      let rows = t.filter((r) => r.club_id === p[0]);
      for (const col of ["player_id", "guardian_id", "consent_type", "status"]) {
        const m = sql.match(new RegExp(`${col} = \\$(\\d+)`));
        if (m) {
          const idx = Number(m[1]) - 1;
          rows = rows.filter((r) => r[col] === p[idx]);
        }
      }
      return this.ok([{ count: String(rows.length) }]);
    }

    if (
      sql.startsWith("UPDATE guardian_consents SET status = $3")
    ) {
      const row = t.find(
        (r) =>
          r.club_id === p[0] &&
          r.id === p[1] &&
          ["pending", "granted"].includes(String(r.status)),
      );
      if (!row) return this.ok([], 0);
      const status = p[2] as string;
      row.status = status;
      if (status === "granted") row.granted_at = now();
      if (status === "withdrawn") row.withdrawn_at = now();
      if (status === "granted" && row.valid_until) {
        row.expires_at = row.valid_until;
      }
      row.updated_at = now();
      return this.ok([row]);
    }

    if (sql.startsWith("UPDATE guardian_consents SET status = 'expired'")) {
      const ts = Date.now();
      const expired = t.filter((r) => {
        if (r.status !== "granted") return false;
        const exp = r.expires_at ? Date.parse(String(r.expires_at)) : null;
        const vu = r.valid_until ? Date.parse(String(r.valid_until)) : null;
        const overdue =
          (exp !== null && exp <= ts) || (vu !== null && vu <= ts);
        if (!overdue) return false;
        if (sql.includes("AND id = $1")) return r.id === p[0];
        return true;
      });
      for (const r of expired) {
        r.status = "expired";
        r.updated_at = now();
      }
      return this.ok(expired.map((r) => ({ id: r.id })));
    }

    if (sql.startsWith("UPDATE guardian_consents SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      const setPart = sql.slice(
        sql.indexOf("SET ") + 4,
        sql.indexOf(" WHERE "),
      );
      for (const m of setPart.matchAll(/(\w+) = \$(\d+)/g)) {
        row[m[1]!] = p[Number(m[2]) - 1];
      }
      row.updated_at = now();
      return this.ok([row]);
    }

    return null;
  }

  private consentHistory(sql: string, p: unknown[]) {
    const t = this.tables.guardian_consent_history;

    if (sql.startsWith("INSERT INTO guardian_consent_history")) {
      const row: Row = {
        id: nextId("hist"),
        club_id: p[0],
        consent_id: p[1],
        player_id: p[2],
        guardian_id: p[3],
        action: p[4],
        actor_id: p[5],
        notes: p[6],
        metadata: JSON.parse(String(p[7])),
        created_at: now(),
      };
      t.push(row);
      return this.ok([row], 1);
    }

    if (
      sql.startsWith("SELECT * FROM guardian_consent_history WHERE club_id = $1")
    ) {
      const rows = t.filter(
        (r) => r.club_id === p[0] && r.consent_id === p[1],
      );
      return this.ok(rows);
    }

    return null;
  }

  // ---------------------------------------------------- teams ---

  private teams(sql: string, p: unknown[]) {
    const t = this.tables.academy_teams;

    if (
      sql.startsWith("SELECT id FROM academy_teams WHERE club_id = $1 AND id = $2")
    ) {
      return this.ok(t.filter((r) => r.club_id === p[0] && r.id === p[1]));
    }

    return null;
  }

  private teamPlayers(sql: string, p: unknown[]) {
    if (sql.startsWith("INSERT INTO team_players")) {
      const t = this.tables.team_players;
      const existing = t.find(
        (r) => r.team_id === p[1] && r.player_id === p[2],
      );
      if (existing) {
        existing.left_at = null;
        existing.updated_at = now();
        return this.ok([existing]);
      }
      const row: Row = {
        id: nextId("tp"),
        club_id: p[0],
        team_id: p[1],
        player_id: p[2],
        jersey_number: p[3],
        role: "player",
        joined_at: now(),
        left_at: null,
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    // Roster conflict probe: same season+age group, other team.
    if (sql.includes("tp.team_id <> $3")) {
      const rows = this.tables.team_players
        .filter(
          (r) =>
            r.club_id === p[0] &&
            r.player_id === p[1] &&
            r.left_at == null &&
            r.team_id !== p[2],
        )
        .filter((r) => {
          const team = this.tables.academy_teams.find(
            (tm) => tm.id === r.team_id,
          );
          return (
            team &&
            team.season === p[3] &&
            team.age_group === p[4]
          );
        })
        .map((r) => ({ team_id: r.team_id }));
      return this.ok(rows.slice(0, 1));
    }

    if (sql.includes("FROM team_players tp JOIN academy_teams t")) {
      const rows = this.tables.team_players
        .filter(
          (r) =>
            r.club_id === p[0] &&
            r.player_id === p[1] &&
            r.left_at == null,
        )
        .map((r) => {
          const team = this.tables.academy_teams.find(
            (tm) => tm.id === r.team_id,
          );
          return team
            ? {
                ...team,
                membership_id: r.id,
                membership_jersey_number: r.jersey_number,
                membership_role: r.role,
                membership_joined_at: r.joined_at,
              }
            : null;
        })
        .filter((r): r is Row => r !== null);
      return this.ok(rows);
    }

    return null;
  }

  private transitions(sql: string, p: unknown[]) {
    if (
      sql.startsWith("SELECT * FROM player_transitions WHERE club_id = $1") &&
      sql.includes("player_id = $2")
    ) {
      return this.ok(
        this.tables.player_transitions.filter(
          (r) => r.club_id === p[0] && r.player_id === p[1],
        ),
      );
    }
    return null;
  }

  private development(sql: string, p: unknown[]) {
    if (sql.startsWith("SELECT * FROM development_plans WHERE club_id = $1")) {
      return this.ok(
        this.tables.development_plans.filter(
          (r) => r.club_id === p[0] && r.player_id === p[1],
        ),
      );
    }
    if (sql.startsWith("SELECT * FROM development_goals WHERE club_id = $1")) {
      return this.ok(
        this.tables.development_goals.filter(
          (r) => r.club_id === p[0] && r.player_id === p[1],
        ),
      );
    }
    return null;
  }

  // --------------------------------------------------- coaches --

  private coaches(sql: string, p: unknown[]) {
    if (
      sql.startsWith("SELECT id FROM academy_coaches WHERE club_id = $1 AND user_id = $2")
    ) {
      return this.ok(
        this.tables.academy_coaches.filter(
          (r) => r.club_id === p[0] && r.user_id === p[1] && r.status === "active",
        ),
      );
    }

    if (sql.startsWith("SELECT team_id FROM coach_team_assignments")) {
      return this.ok(
        this.tables.coach_team_assignments
          .filter(
            (r) =>
              r.club_id === p[0] &&
              r.coach_id === p[1] &&
              r.ended_at == null,
          )
          .map((r) => ({ team_id: r.team_id })),
      );
    }

    return null;
  }

  // ------------------------------------------------- misc ------

  private referenceData(sql: string, p: unknown[]) {
    if (sql.startsWith("SELECT attributes FROM academy_reference_data")) {
      const row = this.tables.academy_reference_data.find(
        (r) => r.domain === "age_group" && r.key === p[0] && r.active,
      );
      return this.ok(row ? [{ attributes: row.attributes }] : []);
    }
    return null;
  }

  private outbox(sql: string, p: unknown[]) {
    if (sql.startsWith("INSERT INTO event_outbox")) {
      const row: Row = {
        id: nextId("outbox"),
        club_id: p[0],
        event_name: p[1],
        aggregate_type: p[2],
        aggregate_id: p[3],
        payload: JSON.parse(String(p[4])),
        status: "pending",
        attempts: 0,
        created_at: now(),
      };
      this.tables.event_outbox.push(row);
      return this.ok([{ id: row.id }]);
    }
    return null;
  }

  private audit(sql: string, p: unknown[]) {
    if (sql.startsWith("INSERT INTO audit_logs")) {
      const row: Row = {
        id: nextId("audit"),
        club_id: p[0],
        actor_id: p[1],
        actor_type: p[2],
        action: p[3],
        resource_type: p[4],
        resource_id: p[5],
        outcome: p[6],
        request_id: p[7],
        metadata: JSON.parse(String(p[8])),
        created_at: now(),
      };
      this.tables.audit_logs.push(row);
      return this.ok([row], 1);
    }
    return null;
  }

  // -------------------------------------------- generic CRUD --
  //
  // Fallback for the repository query shapes that are plain
  // single-table CRUD: INSERT ... (cols) VALUES (...) RETURNING *,
  // SELECT * FROM t WHERE club_id = $1 [AND col = $n ...],
  // UPDATE t SET col = $n ... WHERE club_id = $1 AND id = $2
  // RETURNING *, and COUNT(*) variants. Anything more complex
  // (JOINs, subqueries, aggregates) still needs a dedicated
  // handler above.

  // ---------------------------------------------------- trials --

  private trials(sql: string, p: unknown[]) {
    if (
      sql.includes("FROM trials") &&
      sql.includes("lower(applicant_email)")
    ) {
      const open = new Set(["applied", "invited", "attended"]);
      const email = String(p[1]).toLowerCase();
      const rows = this.tables.trials
        .filter(
          (r) =>
            r.club_id === p[0] &&
            String(r.applicant_email ?? "").toLowerCase() === email &&
            open.has(String(r.status)),
        )
        .sort(
          (a, b) =>
            String(b.created_at ?? "").localeCompare(
              String(a.created_at ?? ""),
            ),
        )
        .slice(0, 1);
      return this.ok(rows);
    }
    return null;
  }

  private generic(sql: string, p: unknown[]) {
    return (
      this.genericInsert(sql, p) ??
      this.genericUpdate(sql, p) ??
      this.genericSelect(sql, p)
    );
  }

  private tableFor(name: string): Row[] | null {
    const tables = this.tables as unknown as Record<
      string,
      Row[] | undefined
    >;
    return tables[name] ?? null;
  }

  /** Splits a comma list respecting parentheses and quotes. */
  private splitTopLevel(input: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let quote = false;
    let current = "";
    for (const ch of input) {
      if (ch === "'") quote = !quote;
      if (!quote) {
        if (ch === "(") depth += 1;
        if (ch === ")") depth -= 1;
        if (ch === "," && depth === 0) {
          parts.push(current);
          current = "";
          continue;
        }
      }
      current += ch;
    }
    if (current.trim()) parts.push(current);
    return parts.map((s) => s.trim());
  }

  /** Resolves one SQL value expression against params. */
  private resolveExpr(expr: string, p: unknown[]): unknown {
    let e = expr.trim();
    // Strip a trailing cast: $3::date, 'x'::jsonb, now()::timestamptz
    e = e.replace(/::[a-zA-Z_]+(\[\])?$/, "").trim();

    const param = e.match(/^\$(\d+)$/);
    if (param) return p[Number(param[1]) - 1];

    // $n::type and $n::type - 1 (date arithmetic used by repos)
    const castParam = e.match(/^\$(\d+)::[a-zA-Z_]+(\s*-\s*1)?$/);
    if (castParam) {
      const v = p[Number(castParam[1]) - 1];
      if (castParam[2] && typeof v === "string") {
        const d = new Date(v);
        d.setUTCDate(d.getUTCDate() - 1);
        return d.toISOString().slice(0, 10);
      }
      return v;
    }

    if (e.startsWith("'") && e.endsWith("'")) {
      return e.slice(1, -1).replaceAll("''", "'");
    }
    if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
    if (e === "true") return true;
    if (e === "false") return false;
    if (/^null$/i.test(e)) return null;
    if (/^now\(\)/i.test(e)) return now();
    if (/^current_date$/i.test(e))
      return new Date().toISOString().slice(0, 10);
    if (/^gen_random_uuid\(\)/i.test(e)) return nextId("row");
    if (/^uuid_generate/.test(e)) return nextId("row");
    if (/^\{\}/.test(e) || e === "'{}'") return {};
    // JSON literal or function call we don't model: keep raw.
    return e;
  }

  /** Column defaults the real schema applies when INSERT omits them. */
  private static readonly TABLE_DEFAULTS: Record<string, Row> = {
    academy_teams: { status: "active" },
    academy_coaches: { status: "active" },
    contracts: { status: "draft", renewals: 0 },
    training_sessions: { status: "scheduled" },
    development_plans: { status: "active" },
    development_goals: { status: "not_started" },
    assessments: { status: "draft" },
    registrations: { status: "draft", fee_status: "unpaid" },
    player_transitions: { status: "proposed" },
    academy_events: { status: "scheduled" },
    event_participants: { rsvp_status: "pending" },
    education_commitments: {
      status: "active",
      enrollment_status: "enrolled",
    },
    scholarships: { status: "applied" },
    player_placements: { status: "proposed" },
    fixtures: { status: "scheduled", is_home: true },
    pathways: { stages: "[]", active: true },
    session_coaches: { role: "coach" },
    trial_feedback: { source: "coach" },
    safeguarding_cases: {
      immediate_risk: false,
      opened_at: "__NOW__",
    },
    documents: { classification: "internal" },
  };

  private genericInsert(sql: string, p: unknown[]) {
    const m = sql.match(
      /^INSERT INTO (\w+)\s*\(([^)]+)\)\s*VALUES\s*\((.+)\)\s*(?:ON CONFLICT[\s\S]*?)?RETURNING \*$/,
    );
    if (!m) return null;
    const table = this.tableFor(m[1]!);
    if (!table) return null;

    const columns = this.splitTopLevel(m[2]!);
    // Values may contain nested parens; split top-level only and
    // require the same count as columns.
    const rawValues = this.splitTopLevel(m[3]!);
    if (rawValues.length !== columns.length) return null;

    const row: Row = {};
    for (const [col, value] of Object.entries(
      FakeSqlClient.TABLE_DEFAULTS[m[1]!] ?? {},
    )) {
      row[col] = value === "__NOW__" ? now() : value;
    }
    columns.forEach((col, i) => {
      row[col] = this.resolveExpr(rawValues[i]!, p);
    });
    if (row.id === undefined || row.id === null) {
      row.id = nextId(m[1]!);
    }
    if (row.created_at === undefined) row.created_at = now();
    if (row.updated_at === undefined) row.updated_at = now();
    table.push(row);
    return this.ok([row]);
  }

  /** Parses `col = expr` assignments out of an UPDATE SET clause. */
  private parseAssignments(
    setClause: string,
    p: unknown[],
  ): Record<string, unknown> | null {
    const out: Record<string, unknown> = {};
    for (const part of this.splitTopLevel(setClause)) {
      const am = part.match(/^(\w+)\s*=\s*([\s\S]+)$/);
      if (!am) return null;
      out[am[1]!] = this.resolveExpr(am[2]!, p);
    }
    return out;
  }

  /** Extracts simple `col = $n|'lit'|now()` conditions. */
  private matchWhere(
    where: string,
    p: unknown[],
  ): ((row: Row) => boolean) | null {
    const conditions = where
      .split(/\s+AND\s+/i)
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const tests: ((row: Row) => boolean)[] = [];
    for (const cond of conditions) {
      const nullM = cond.match(/^(?:\w+\.)?(\w+)\s+IS\s+(NOT\s+)?NULL$/i);
      if (nullM) {
        const col = nullM[1]!;
        const negate = Boolean(nullM[2]);
        tests.push((row) =>
          negate ? row[col] != null : row[col] == null,
        );
        continue;
      }
      // Bare boolean column: `AND active` means `active IS TRUE`.
      const bare = cond.match(/^(?:\w+\.)?(\w+)$/);
      if (bare) {
        const col = bare[1]!;
        tests.push((row) => Boolean(row[col]));
        continue;
      }
      const cm = cond.match(
        /^(?:\w+\.)?(\w+)\s*(=|<>|!=|<=|>=|<|>)\s*(\$\d+(?:::[a-zA-Z_]+)?|'(?:[^']|'')*'|now\(\)|true|false|null)$/i,
      );
      if (!cm) return null;
      const col = cm[1]!;
      const op = cm[2]!.toUpperCase();
      const expected = this.resolveExpr(cm[3]!, p);
      tests.push((row) => {
        const actual = row[col];
        switch (op) {
          case "=":
            return actual === expected;
          case "<>":
          case "!=":
            return actual !== expected;
          case "<=":
            return (actual as never) <= (expected as never);
          case ">=":
            return (actual as never) >= (expected as never);
          case "<":
            return (actual as never) < (expected as never);
          case ">":
            return (actual as never) > (expected as never);
          default:
            return false;
        }
      });
    }
    return (row) => tests.every((t) => t(row));
  }

  private genericUpdate(sql: string, p: unknown[]) {
    const m = sql.match(
      /^UPDATE (\w+)\s+SET\s+([\s\S]+?)\s+WHERE\s+([\s\S]+?)(?:\s+RETURNING \*)?$/,
    );
    if (!m) return null;
    const table = this.tableFor(m[1]!);
    if (!table) return null;

    const assigns = this.parseAssignments(m[2]!, p);
    const where = this.matchWhere(m[3]!, p);
    if (!assigns || !where) return null;

    const matches = table.filter(where);
    for (const row of matches) {
      Object.assign(row, assigns);
      row.updated_at = now();
    }
    const returning = /RETURNING \*$/i.test(sql);
    return this.ok(
      returning ? matches.map((r) => ({ ...r })) : [],
      matches.length,
    );
  }

  private genericSelect(sql: string, p: unknown[]) {
    // SELECT [cols] FROM t WHERE ... [ORDER BY ...] [LIMIT .. OFFSET ..]
    const m = sql.match(
      /^SELECT\s+[\s\S]+?\s+FROM\s+(\w+)(?:\s+\w+)?\s+WHERE\s+([\s\S]+?)(?:\s+ORDER BY\s+[\s\S]+?)?(?:\s+LIMIT\s+[\s\S]+)?$/,
    );
    if (!m) return null;
    const table = this.tableFor(m[1]!);
    if (!table) return null;

    // Strip trailing clauses that aren't WHERE conditions.
    let whereText = m[2]!;
    const orderIdx = whereText.search(/\s+ORDER BY\s/i);
    if (orderIdx >= 0) whereText = whereText.slice(0, orderIdx);
    const limitIdx = whereText.search(/\s+LIMIT\s/i);
    if (limitIdx >= 0) whereText = whereText.slice(0, limitIdx);
    // FOR UPDATE / FOR SHARE locks
    whereText = whereText.replace(/\s+FOR\s+(UPDATE|SHARE)[\s\S]*$/i, "");

    const where = this.matchWhere(whereText, p);
    if (!where) return null;

    // Return copies: real Postgres hands back snapshots, and
    // services compare pre-update state after mutating rows.
    let rows = table.filter(where).map((r) => ({ ...r }));

    const isCount = /^SELECT\s+COUNT\(/i.test(sql);
    if (isCount) {
      return this.ok([{ count: String(rows.length) }]);
    }

    const limitM = sql.match(/LIMIT\s+(\$\d+|\d+)\s+OFFSET\s+(\$\d+|\d+)/i);
    if (limitM) {
      const limit = this.resolveExpr(limitM[1]!, p) as number;
      const offset = this.resolveExpr(limitM[2]!, p) as number;
      rows = rows.slice(offset, offset + limit);
    } else {
      const limitOnly = sql.match(/LIMIT\s+(\$\d+|\d+)/i);
      if (limitOnly) {
        const limit = this.resolveExpr(limitOnly[1]!, p) as number;
        rows = rows.slice(0, limit);
      }
    }

    return this.ok(rows);
  }
}

