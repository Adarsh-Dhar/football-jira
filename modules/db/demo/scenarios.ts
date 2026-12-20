import type { Client } from "pg";
import {
  insertScenarioRow,
  pickLiteral,
  type TableInfo,
} from "./core.ts";

/**
 * MATCHDAY OS — Demo Club Setup (scenario layer)
 *
 * Curated, deliberately connected records for the testing scenarios the
 * demo club exists for: squad states, injuries, suspensions, contracts,
 * fixtures, finance, recruitment, travel, HR, academy and governance.
 * The generic filler (core.ts) already guarantees baseline coverage of
 * every tenant table; this layer adds the realistic, relationship-rich
 * records that make end-to-end workflow testing possible.
 *
 * Column names below match the real schema; any NOT NULL column not
 * listed here is filled by the shared generator in core.ts.
 */

export interface ScenarioContext {
  clubId: string;
  runId: string;
  infos: Map<string, TableInfo>;
  allTables: Set<string>;
  ids: Map<string, string>;
  players: { id: string; name: string; role: string; position: string }[];
  staff: { id: string; name: string; dept: string }[];
  fixtures: { id: string; label: string; kickoff: string; home: boolean; status: string }[];
  departments: Map<string, string>;
  seasonId: string;
  competitionId: string;
  firstTeamSquadId: string;
  reservesSquadId: string;
  stadiumFacilityId: string;
  trainingFacilityId: string;
  supplierIds: string[];
  budgetId: string;
  matchweekIds: string[];
  academyTeamIds: string[];
  academyCoachIds: string[];
  academyPlayers: { id: string; name: string; scenario: string }[];
}

export interface ScenarioError {
  scenario: string;
  table: string;
  error: string;
}

const errors: ScenarioError[] = [];

function lit(
  ctx: ScenarioContext,
  table: string,
  column: string,
  prefs: (string | RegExp)[] = [],
): string | null {
  const info = ctx.infos.get(table);
  if (!info) return null;
  return pickLiteral(info, column, prefs);
}

async function ins(
  db: Client,
  ctx: ScenarioContext,
  table: string,
  values: Record<string, unknown>,
  scenario: string,
  rowIndex = 0,
): Promise<Record<string, unknown> | null> {
  try {
    return await insertScenarioRow(
      db,
      ctx.infos,
      ctx.allTables,
      { clubId: ctx.clubId, runId: ctx.runId },
      table,
      values,
      rowIndex,
    );
  } catch (err) {
    errors.push({
      scenario,
      table,
      error: (err instanceof Error ? err.message : String(err)).slice(0, 300),
    });
    return null;
  }
}

function idOf(row: Record<string, unknown> | null): string {
  return row && typeof row.id === "string" ? row.id : "";
}

function byRole(ctx: ScenarioContext, role: string) {
  return ctx.players.find((p) => p.role === role);
}

// ---------------------------------------------------------------------------
// 1. Club structure: season, competition, departments, squads, academy teams
// ---------------------------------------------------------------------------

async function seedStructure(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "structure";

  const season = await ins(db, ctx, "season_seasons", {
    title: "2026/27",
    starts_on: "2026-07-01",
    ends_on: "2027-06-30",
    status: lit(ctx, "season_seasons", "status", [/^active$/]) ?? "active",
  }, S);
  ctx.seasonId = idOf(season);

  const comp = await ins(db, ctx, "fixt_competitions", {
    name: "Demo Premier Division",
    season: "2026/27",
    competition_type: "league",
    status: lit(ctx, "fixt_competitions", "status", [/^active$/]) ?? "active",
  }, S);
  ctx.competitionId = idOf(comp);

  const deptDefs: [string, string][] = [
    ["Football Operations", "FOO"],
    ["Academy & Youth Development", "ACD"],
    ["Medical & Performance", "MED"],
    ["Finance & Commercial", "FIN"],
    ["People & Culture", "HRC"],
    ["Club Operations", "OPS"],
    ["Media & Communications", "COM"],
    ["Governance & Compliance", "GOV"],
  ];
  for (const [name, code] of deptDefs) {
    const row = await ins(db, ctx, "dept_departments", {
      name,
      code,
      status: lit(ctx, "dept_departments", "status", [/^active$/]) ?? "active",
    }, S);
    if (row) ctx.departments.set(name, idOf(row));
  }
  // Dept memberships linking staff to departments.
  for (let i = 0; i < Math.min(ctx.staff.length, 8); i++) {
    const deptId = [...ctx.departments.values()][i % ctx.departments.size];
    if (deptId) {
      await ins(db, ctx, "dept_members", {
        department_id: deptId,
        person_id: ctx.staff[i]!.id,
        role_title: ctx.staff[i]!.dept,
        status: lit(ctx, "dept_members", "status") ?? "active",
      }, S, i);
    }
  }

  const squadDefs: [string, string, string][] = [
    ["First Team", "first_team", "first"],
    ["Reserves", "reserve", "reserves"],
  ];
  for (const [name, type, key] of squadDefs) {
    const row = await ins(db, ctx, "squad_squads", {
      name,
      season: "2026/27",
      squad_type: type,
      status: lit(ctx, "squad_squads", "status", [/^active$/]) ?? "active",
    }, S);
    if (key === "first") ctx.firstTeamSquadId = idOf(row);
    if (key === "reserves") ctx.reservesSquadId = idOf(row);
  }

  const teams: [string, string][] = [
    ["U18", "U18"],
    ["U21", "U21"],
  ];
  for (const [name, age] of teams) {
    const row = await ins(db, ctx, "academy_teams", {
      name: `Demo Academy ${name}`,
      age_group: age,
      season: "2026/27",
      status: lit(ctx, "academy_teams", "status") ?? "active",
    }, S);
    if (row) ctx.academyTeamIds.push(idOf(row));
  }
}

// ---------------------------------------------------------------------------
// 2. People: 15 staff, 25 first-team players, 12 academy players, guardians
// ---------------------------------------------------------------------------

const STAFF: [string, string][] = [
  ["Miguel Sousa", "Head Coach"],
  ["Rui Tavares", "Assistant Coach"],
  ["Paulo Neves", "Goalkeeping Coach"],
  ["Sérgio Lima", "Fitness Coach"],
  ["Dr. André Fonseca", "Chief Medical Officer"],
  ["Inês Cardoso", "Physiotherapist"],
  ["Marta Ribeiro", "Sports Scientist"],
  ["Jorge Almeida", "Chief Scout"],
  ["Carla Nunes", "Recruitment Analyst"],
  ["Tiago Pires", "Team Manager"],
  ["Beatriz Costa", "Kit Manager"],
  ["Ruben Duarte", "Media Officer"],
  ["Sofia Marques", "Commercial Manager"],
  ["Hugo Leitão", "Operations Manager"],
  ["Leonor Vaz", "Academy Manager"],
];

const SQUAD: [string, string, number, string][] = [
  ["Rui Almeida", "GK", 1, "available"],
  ["Tiago Mendes", "RB", 2, "injured_rehab"],
  ["Bruno Carvalho", "CB", 3, "injured_clearance"],
  ["Carlos Rocha", "CB", 4, "suspended"],
  ["André Esteves", "LB", 5, "registration_pending"],
  ["Nuno Barros", "CDM", 6, "contract_expiring"],
  ["Diogo Farias", "CM", 8, "contract_renewal"],
  ["Gonçalo Prata", "CM", 10, "new_signing"],
  ["Rafael Costa", "CAM", 11, "available"],
  ["João Paulo", "RW", 7, "available"],
  ["Miguel Torres", "LW", 9, "available"],
  ["Pedro Sales", "ST", 14, "available"],
  ["Tiago Lopes", "ST", 19, "available"],
  ["Ruben Costa", "RB", 15, "available"],
  ["Hugo Silva", "CB", 17, "available"],
  ["Gonçalo Reis", "LB", 18, "available"],
  ["André Gomes", "CDM", 20, "available"],
  ["Nuno Freitas", "CM", 21, "available"],
  ["Diogo Martins", "CAM", 22, "available"],
  ["Rafael Pinto", "RW", 23, "available"],
  ["João Santos", "LW", 24, "available"],
  ["Pedro Almeida", "ST", 25, "available"],
  ["Tiago Rocha", "GK", 12, "available"],
  ["Ruben Alves", "CB", 13, "available"],
  ["Hugo Mendes", "CM", 16, "available"],
  ["Gonçalo Costa", "RW", 26, "available"],
];

const ACADEMY: [string, string, string, string][] = [
  ["Duarte", "Fonseca", "2008-03-14", "promotion_eligible"],
  ["Martim", "Ribeiro", "2008-06-02", "guardian_pending"],
  ["Francisco", "Lopes", "2008-01-22", "active"],
  ["Afonso", "Marques", "2007-11-05", "active"],
  ["Tomás", "Cardoso", "2008-08-19", "active"],
  ["Rodrigo", "Neves", "2008-04-30", "active"],
  ["Bernardo", "Pereira", "2007-09-12", "active"],
  ["Joaquim", "Santos", "2008-12-01", "active"],
  ["Mateus", "Ferreira", "2008-02-17", "active"],
  ["Salvador", "Oliveira", "2007-07-25", "active"],
  ["Vicente", "Sousa", "2008-10-08", "active"],
  ["Dinis", "Gomes", "2008-05-27", "active"],
];

async function seedPeople(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "people";

  const deptIds = [...ctx.departments.values()];
  for (let i = 0; i < STAFF.length; i++) {
    const [name, title] = STAFF[i]!;
    const row = await ins(db, ctx, "hr_staff", {
      full_name: name,
      job_title: title,
      department_id: deptIds[i % deptIds.length] ?? null,
      start_on: "2025-07-01",
      status: lit(ctx, "hr_staff", "status", [/^active$/]) ?? "active",
    }, S, i);
    if (row) ctx.staff.push({ id: idOf(row), name, dept: title });
  }

  for (let i = 0; i < SQUAD.length; i++) {
    const [name, position, number, role] = SQUAD[i]!;
    const row = await ins(db, ctx, "squad_players", {
      full_name: name,
      position,
      squad_number: number,
      date_of_birth: `19${88 + (i % 10)}-0${(i % 9) + 1}-1${i % 9}`,
      nationality: "PT",
      status: lit(ctx, "squad_players", "status", [/^active$/]) ?? "active",
    }, S, i);
    if (row) ctx.players.push({ id: idOf(row), name, role, position });
  }

  for (let i = 0; i < ctx.players.length; i++) {
    const p = ctx.players[i]!;
    await ins(db, ctx, "squad_memberships", {
      squad_id: ctx.firstTeamSquadId,
      player_id: p.id,
      joined_on: "2026-07-01",
      status: lit(ctx, "squad_memberships", "status", [/^active|registered|confirmed/]) ?? "active",
      depth_order: i + 1,
    }, S, i);
    // Emergency contacts + availability baseline for every player.
    await ins(db, ctx, "squad_emergency_contacts", {
      player_id: p.id,
      contact_name: `Emergency Contact ${i + 1}`,
      relationship: i % 2 === 0 ? "parent" : "partner",
      phone: `+351 93${String(1000000 + i * 111111).slice(0, 7)}`,
    }, S, i);
    await ins(db, ctx, "squad_availability", {
      player_id: p.id,
      availability_status:
        p.role === "available" ? "available" : "unavailable",
      source_module: "demo-seed",
      effective_from: "2026-09-01",
      status: lit(ctx, "squad_availability", "status") ?? "active",
    }, S, i);
  }

  // Academy players.
  for (let i = 0; i < ACADEMY.length; i++) {
    const [first, last, dob, scenario] = ACADEMY[i]!;
    const row = await ins(db, ctx, "academy_players", {
      first_name: first,
      last_name: last,
      date_of_birth: dob,
      gender: "male",
      status: lit(ctx, "academy_players", "status", [/^active$/]) ?? "active",
      joined_at: "2025-08-01T09:00:00Z",
    }, S, i);
    if (row) {
      ctx.academyPlayers.push({ id: idOf(row), name: `${first} ${last}`, scenario });
    }
  }

  // Academy coaches.
  for (let i = 0; i < 3; i++) {
    const row = await ins(db, ctx, "academy_coaches", {
      first_name: ["Demo", "Youth", "Academy"][i]!,
      last_name: ["Coach One", "Coach Two", "Coach Three"][i]!,
      email: `academy.coach${i + 1}@example.invalid`,
      status: lit(ctx, "academy_coaches", "status") ?? "active",
    }, S, i);
    if (row) ctx.academyCoachIds.push(idOf(row));
  }

  // Link academy players to teams (round-robin U18/U21).
  for (let i = 0; i < ctx.academyPlayers.length; i++) {
    const ap = ctx.academyPlayers[i]!;
    const teamId = ctx.academyTeamIds[i % Math.max(ctx.academyTeamIds.length, 1)];
    if (teamId) {
      await ins(db, ctx, "team_players", {
        team_id: teamId,
        player_id: ap.id,
        jersey_number: i + 1,
        role: "player",
        joined_at: "2025-08-01T09:00:00Z",
      }, S, i);
    }
  }

  // Guardians + consents + player_guardians links.
  const guardianFirst = ["Helena", "Rui", "Carla", "Nuno"];
  const guardianLast = ["Duarte", "Faria", "Lopes", "Marques"];
  for (let i = 0; i < 4; i++) {
    const g = await ins(db, ctx, "guardians", {
      first_name: guardianFirst[i]!,
      last_name: guardianLast[i]!,
      email: `guardian${i + 1}@example.invalid`,
      phone: `+351 92${String(1000000 + i * 111111).slice(0, 7)}`,
      emergency_contact: i === 0,
    }, S, i);
    if (!g) continue;
    const gid = idOf(g);
    for (let j = 0; j < 3; j++) {
      const ap = ctx.academyPlayers[(i * 3 + j) % ctx.academyPlayers.length];
      if (ap) {
        await ins(db, ctx, "player_guardians", {
          player_id: ap.id,
          guardian_id: gid,
          relationship: ["parent", "legal_guardian", "other"][j]!,
          is_primary: j === 0,
          can_collect: true,
          can_consent: true,
          active: true,
        }, S, j);
      }
    }
    // Guardian consents: the "guardian_pending" academy player stays pending.
    // The rotating index picks players 0,3,6,9 which never includes the
    // pending player (index 1), so guardian 0 is pinned to it explicitly.
    const pendingAp = ctx.academyPlayers.find(
      (a) => a.scenario === "guardian_pending",
    );
    const ap =
      i === 0 && pendingAp
        ? pendingAp
        : ctx.academyPlayers[i * 3 % Math.max(ctx.academyPlayers.length, 1)];
    if (ap) {
      const pending = ap.scenario === "guardian_pending";
      await ins(db, ctx, "guardian_consents", {
        player_id: ap.id,
        guardian_id: gid,
        consent_type: "medical",
        status: pending
          ? (lit(ctx, "guardian_consents", "status", [/pending|requested|awaiting|incomplete/i]) ?? "pending")
          : (lit(ctx, "guardian_consents", "status", [/granted|approved|complete|valid/i]) ?? "granted"),
        granted_at: pending ? null : "2026-07-20T10:00:00Z",
        purpose: "academy_registration",
      }, S, i);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Fixtures, matchweeks, training, tactics, matchday ops
// ---------------------------------------------------------------------------

const OPPONENTS = [
  "FC Norte", "Sporting Demos", "United Demo", "Racing Demo",
  "Atlético Demo", "Real Demo", "Barça Demo", "City Demo",
];

async function seedFixtures(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "fixtures";

  // Fixture and matchweek dates are anchored to the seed date so a
  // reseeded demo always has played history AND upcoming fixtures -
  // the matchweek workspace leads with future kickoffs.
  const anchorIso = new Date().toISOString();
  const day = (offset: number) => isoDay(anchorIso, offset);

  // One closed matchweek, one just-finished still "active", and the
  // current planning week which runs past today.
  const mwDefs: [string, number, number, string][] = [
    ["Matchweek 5", -35, -29, "completed"],
    ["Matchweek 6", -28, -22, "active"],
    ["Matchweek 7", -7, 13, "planning"],
  ];
  const matchweekRanges: { id: string; start: string; end: string }[] = [];
  for (const [label, startOff, endOff, st] of mwDefs) {
    const row = await ins(db, ctx, "fixt_matchweeks", {
      label,
      starts_on: day(startOff),
      ends_on: day(endOff),
      status: lit(ctx, "fixt_matchweeks", "status", [new RegExp(st, "i")]) ?? st,
    }, S);
    if (row) {
      const id = idOf(row);
      ctx.matchweekIds.push(id);
      matchweekRanges.push({ id, start: day(startOff), end: day(endOff) });
    }
  }

  // 10 fixtures: first 4 played inside the closed/active weeks, the
  // next 6 scheduled inside the current planning week (all upcoming).
  const KICKOFFS: [number, number][] = [
    [-32, 19], [-30, 19], [-28, 14], [-26, 19],
    [1, 19], [3, 14], [5, 19], [7, 14], [9, 19], [12, 14],
  ];
  for (let i = 0; i < KICKOFFS.length; i++) {
    const [offset, hour] = KICKOFFS[i]!;
    const played = i < 4;
    const kickoff = isoTs(anchorIso, offset, hour);
    const home = i % 2 === 0;
    const fixture = await ins(db, ctx, "fixt_fixtures", {
      competition_id: ctx.competitionId || null,
      opponent: OPPONENTS[i % OPPONENTS.length]!,
      kickoff_at: kickoff,
      venue: home ? "Demo Stadium" : `${OPPONENTS[i % OPPONENTS.length]} Arena`,
      home_away: home ? "home" : "away",
      status: played
        ? (lit(ctx, "fixt_fixtures", "status", [/played|completed|ft/i]) ?? "played")
        : (lit(ctx, "fixt_fixtures", "status", [/scheduled|upcoming|planned/i]) ?? "scheduled"),
    }, S, i);
    if (!fixture) continue;
    const fid = idOf(fixture);
    const label = `${home ? "vs" : "@"} ${OPPONENTS[i % OPPONENTS.length]} (${kickoff.slice(0, 10)})`;
    ctx.fixtures.push({ id: fid, label, kickoff, home, status: played ? "played" : "scheduled" });
    // Assign prep tasks to the matchweek whose date range contains
    // the kickoff (same rule the matchweek workspace applies).
    const kickoffDate = kickoff.slice(0, 10);
    const mwId =
      matchweekRanges.find(
        (m) => m.start <= kickoffDate && kickoffDate <= m.end,
      )?.id ??
      ctx.matchweekIds[Math.min(Math.floor(i / 4), ctx.matchweekIds.length - 1)];
    if (mwId) {
      await ins(db, ctx, "fixt_matchweek_tasks", {
        matchweek_id: mwId,
        title: `Prepare ${label}`,
        due_at: kickoff,
        status: lit(ctx, "fixt_matchweek_tasks", "status") ?? "open",
      }, S, i);
    }
  }

  // Matchday squads: per-player rows for the next scheduled fixture.
  const next = ctx.fixtures.find((f) => f.status === "scheduled");
  if (next) {
    const available = ctx.players.filter((p) => p.role === "available");
    const injured = ctx.players.filter((p) => p.role.startsWith("injured"));
    const suspended = byRole(ctx, "suspended");
    for (let i = 0; i < available.slice(0, 18).length; i++) {
      const p = available[i]!;
      // fixt_matchday_squads has UNIQUE(club_id, fixture_id, role) WHERE
      // role IS NOT NULL — leave role NULL and use classification instead.
      await ins(db, ctx, "fixt_matchday_squads", {
        fixture_id: next.id,
        player_id: p.id,
        role: null,
        classification: i < 11 ? "starter" : "substitute",
        status: lit(ctx, "fixt_matchday_squads", "status", [/selected|bench/i]) ?? "selected",
        approval_status: lit(ctx, "fixt_matchday_squads", "approval_status", [/approved|pending/i]) ?? "approved",
      }, S, i);
      await ins(db, ctx, "squad_selections", {
        fixture_id: next.id,
        player_id: p.id,
        status: lit(ctx, "squad_selections", "status", [/confirmed|proposed/i]) ?? "confirmed",
      }, S, i);
    }
    // Deliberately exclude injured + suspended players, but record their checks.
    for (const p of [...injured, ...(suspended ? [suspended] : [])]) {
      await ins(db, ctx, "fixt_matchday_squads", {
        fixture_id: next.id,
        player_id: p.id,
        role: null,
        classification: "excluded",
        status: lit(ctx, "fixt_matchday_squads", "status", [/excluded/i]) ?? "excluded",
        approval_status: lit(ctx, "fixt_matchday_squads", "approval_status", [/rejected/i]) ?? "rejected",
      }, S);
    }
    // Team sheet document for the fixture.
    await ins(db, ctx, "fixt_matchday_team_sheets", {
      fixture_id: next.id,
      formation: "4-3-3",
      starter_count: 11,
      status: lit(ctx, "fixt_matchday_team_sheets", "status", [/submitted|confirmed/i]) ?? "submitted",
      submitted_by: ctx.staff[9]?.id ?? null,
      submitted_at: new Date(
        new Date(next.kickoff).getTime() - 2 * 86400000,
      ).toISOString(),
    }, S);
    await ins(db, ctx, "mday_matchday_plans", {
      title: `Matchday plan — ${next.label}`,
      fixture_id: next.id,
      starts_at: next.kickoff,
      status: lit(ctx, "mday_matchday_plans", "status", [/draft|in_progress/i]) ?? "draft",
    }, S);
    await ins(db, ctx, "comp_match_officials", {
      fixture_id: next.id,
      official_name: "Demo Referee One",
      role: "referee",
    }, S);
    await ins(db, ctx, "comp_eligibility_checks", {
      fixture_id: next.id,
      player_id: suspended?.id ?? ctx.players[3]?.id,
      result: "ineligible",
      status: lit(ctx, "comp_eligibility_checks", "status") ?? "flagged",
    }, S);
    const injP = injured[0];
    if (injP) {
      await ins(db, ctx, "comp_eligibility_checks", {
        fixture_id: next.id,
        player_id: injP.id,
        result: "ineligible",
        status: lit(ctx, "comp_eligibility_checks", "status") ?? "flagged",
      }, S, 1);
    }
  }

  // Matchweek sign-off for the closed matchweek.
  if (ctx.matchweekIds[0]) {
    await ins(db, ctx, "fixt_matchweek_signoffs", {
      matchweek_id: ctx.matchweekIds[0],
      department: "operations",
      status: lit(ctx, "fixt_matchweek_signoffs", "status", [/signed|completed|approved/i]) ?? "signed",
      decided_by: ctx.staff[0]?.id ?? null,
      decided_at: isoTs(anchorIso, mwDefs[0]![2] + 1, 9),
    }, S);
  }

  // Played-fixture reports.
  for (let i = 0; i < 4; i++) {
    const f = ctx.fixtures[i]!;
    await ins(db, ctx, "fixt_match_reports", {
      fixture_id: f.id,
      summary: `FT result recorded for ${f.label}`,
      score: `${2 + (i % 3)}-${i % 2}`,
      status: lit(ctx, "fixt_match_reports", "status", [/finalised|submitted|approved/i]) ?? "finalised",
    }, S, i);
    await ins(db, ctx, "comp_match_documents", {
      fixture_id: f.id,
      doc_type: "match_report",
      file_ref: `demo/reports/${f.id}.pdf`,
      status: lit(ctx, "comp_match_documents", "status") ?? "submitted",
    }, S, i);
  }

  // Training: 2 weeks of sessions + attendance.
  for (let i = 0; i < 10; i++) {
    const week = Math.floor(i / 5);
    const day = (i % 5) + 1;
    const starts = new Date(Date.UTC(2026, 8, 7 + week * 7 + day, 9, 0));
    const sess = await ins(db, ctx, "training_sessions", {
      // team_id references academy_teams — first-team sessions leave it NULL.
      team_id: null,
      title: `Demo Training Session W${week + 1}D${day}`,
      location: i % 2 === 0 ? "Demo Performance Centre" : "Demo Stadium",
      starts_at: starts.toISOString(),
      ends_at: new Date(starts.getTime() + 90 * 60000).toISOString(),
      status: lit(ctx, "training_sessions", "status", [/completed|scheduled/i]) ?? "completed",
      created_by: ctx.staff[0]?.id ?? null,
    }, S, i);
    if (!sess) continue;
    const sid = idOf(sess);
    // attendance_records.player_id references academy_players (schema
    // design), so academy players are the attendees here.
    for (let j = 0; j < Math.min(ctx.academyPlayers.length, 12); j++) {
      const ap = ctx.academyPlayers[j]!;
      const absent = j >= 10;
      await ins(db, ctx, "attendance_records", {
        session_id: sid,
        player_id: ap.id,
        status: absent
          ? (lit(ctx, "attendance_records", "status", [/absent|late|excused/i]) ?? "absent")
          : (lit(ctx, "attendance_records", "status", [/present/i]) ?? "present"),
        recorded_by: ctx.staff[3]?.id ?? null,
        reason: absent ? "injury_management" : null,
      }, S, j);
    }
    // Session participation + coaching links (academy players/coaches).
    for (let j = 0; j < 3; j++) {
      const ap = ctx.academyPlayers[j];
      const coach = ctx.academyCoachIds[j % Math.max(ctx.academyCoachIds.length, 1)];
      if (ap) {
        await ins(db, ctx, "session_participants", {
          session_id: sid,
          player_id: ap.id,
        }, S, j);
      }
      if (coach) {
        await ins(db, ctx, "session_coaches", {
          session_id: sid,
          coach_id: coach,
          role: j === 0 ? "lead" : "assistant",
        }, S, j);
        await ins(db, ctx, "coach_coach_assignments", {
          session_id: sid,
          coach_id: coach,
          role: j === 0 ? "lead" : "assistant",
          status: lit(ctx, "coach_coach_assignments", "status", [/confirmed|assigned/i]) ?? "confirmed",
        }, S, j);
      }
    }
  }

  // Season training plans (team_id -> academy_teams).
  for (let i = 0; i < 2; i++) {
    await ins(db, ctx, "training_plans", {
      team_id: ctx.academyTeamIds[i] ?? null,
      title: `Training plan — block ${i + 1}`,
      period_start: i === 0 ? "2026-09-01" : "2026-10-01",
      period_end: i === 0 ? "2026-09-30" : "2026-10-31",
      objectives: { focus: i === 0 ? "pre_season" : "in_season", priority: "technical" },
      status: lit(ctx, "training_plans", "status", [/active|draft/i]) ?? "active",
      created_by: ctx.staff[0]?.id ?? null,
    }, S, i);
  }

  // Academy training sessions + attendance. Past sessions keep the
  // completed-history records; the upcoming block below gives the
  // session builder planned future work on every reseed.
  for (let i = 0; i < 4; i++) {
    const sess = await ins(db, ctx, "coach_sessions", {
      title: `Academy session — week ${i + 1}`,
      session_date: day(-49 + i * 7),
      start_time: "16:00",
      location: "Demo Performance Centre",
      focus: "technical",
      status: lit(ctx, "coach_sessions", "status", [/completed|planned/i]) ?? "completed",
    }, S, i);
    if (sess) {
      const sid = idOf(sess);
      await ins(db, ctx, "coach_session_plans", {
        session_id: sid,
        objectives: "possession + finishing",
        drills: JSON.stringify([{ name: "rondo", duration_min: 20 }]),
        status: lit(ctx, "coach_session_plans", "status", [/approved|draft/i]) ?? "approved",
      }, S, i);
      for (let j = 0; j < Math.min(ctx.academyPlayers.length, 6); j++) {
        const ap = ctx.academyPlayers[j]!;
        await ins(db, ctx, "coach_attendance", {
          session_id: sid,
          player_id: ap.id,
          status: lit(ctx, "coach_attendance", "status", [/present|expected/i]) ?? "present",
        }, S, j);
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    await ins(db, ctx, "coach_sessions", {
      title: `Academy session — upcoming week ${i + 1}`,
      session_date: day(1 + i * 3),
      start_time: "17:30",
      location: "Demo Performance Centre",
      focus: "tactical",
      status: "planned",
    }, S, i + 4);
  }

  // Tactics: formations + game plans + set pieces + roles.
  const formations: [string, string][] = [
    ["4-3-3", "balanced"],
    ["4-2-3-1", "possession"],
    ["4-4-2", "direct"],
    ["3-5-2", "wide"],
  ];
  const formIds: string[] = [];
  for (const [name, structure] of formations) {
    const row = await ins(db, ctx, "tact_formations", {
      name,
      structure,
      status: lit(ctx, "tact_formations", "status") ?? "active",
    }, S);
    if (row) formIds.push(idOf(row));
  }
  if (next) {
    const plan = await ins(db, ctx, "tact_game_plans", {
      fixture_id: next.id,
      title: `Game plan — ${next.label}`,
      formation: "4-3-3",
      status: lit(ctx, "tact_game_plans", "status", [/draft|finalised/i]) ?? "draft",
    }, S);
    if (plan) {
      const pid = idOf(plan);
      // Structured lineup payload in the shape the tactical board
      // writes: starters ordered GK, DEF row, MID row, FWD row for
      // the 4-3-3 shape so the frontend maps them onto pitch slots
      // in order. Only available players are selected.
      const DEF_POS = ["RB", "CB", "LB", "RWB", "LWB"];
      const MID_POS = ["CDM", "CM", "CAM", "RM", "LM"];
      const FWD_POS = ["RW", "LW", "ST"];
      const eligible = ctx.players.filter((p) => p.role === "available");
      const usedPlayerIds = new Set<string>();
      const take = (positions: string[] | null, count: number) => {
        const out: typeof eligible = [];
        for (const p of eligible) {
          if (out.length >= count) break;
          if (usedPlayerIds.has(p.id)) continue;
          if (positions && !positions.includes(p.position)) continue;
          usedPlayerIds.add(p.id);
          out.push(p);
        }
        return out;
      };
      // Coordinates mirror buildSlots("4-3-3"): GK at y=92, outfield
      // rows at y=8/43/78 from own goal to the opponent's half.
      const lineX = (i: number, n: number) =>
        Math.round(((i + 1) / (n + 1)) * 100);
      const gk = take(["GK"], 1);
      const defs = take(DEF_POS, 4);
      const mids = take(MID_POS, 3);
      const fwds = take(FWD_POS, 3);
      const starters = [
        ...gk.map((p) => ({ playerId: p.id, position: "GK", x: 50, y: 92 })),
        ...defs.map((p, i) => ({
          playerId: p.id, position: "DEF", x: lineX(i, defs.length), y: 8,
        })),
        ...mids.map((p, i) => ({
          playerId: p.id, position: "MID", x: lineX(i, mids.length), y: 43,
        })),
        ...fwds.map((p, i) => ({
          playerId: p.id, position: "FWD", x: lineX(i, fwds.length), y: 78,
        })),
      ];
      const substitutes = eligible
        .filter((p) => !usedPlayerIds.has(p.id))
        .slice(0, 7)
        .map((p) => ({ playerId: p.id }));
      await ins(db, ctx, "tact_lineups", {
        game_plan_id: pid,
        lineup: {
          formation: "4-3-3",
          starters,
          substitutes,
          ...(mids[0] ? { captainId: mids[0].id } : {}),
          notes: "Demo lineup — 4-3-3 vs next opponent.",
        },
        status: lit(ctx, "tact_lineups", "status") ?? "draft",
      }, S);
      for (let i = 0; i < 4; i++) {
        const p = ctx.players.filter((x) => x.role === "available")[i];
        if (p) {
          await ins(db, ctx, "tact_player_roles", {
            game_plan_id: pid,
            player_id: p.id,
            role: ["captain", "playmaker", "target_man", "winger"][i]!,
          }, S, i);
        }
      }
    }
    await ins(db, ctx, "tact_opposition_analyses", {
      fixture_id: next.id,
      opponent: next.label.replace(/^@\s*/, "").split(" ")[0] ?? "opponent",
      summary_ref: "demo/analysis/next-opponent.pdf",
    }, S);
    await ins(db, ctx, "tact_video_sessions", {
      title: `Video session — ${next.label}`,
      scheduled_at: "2026-09-24T14:00:00Z",
      audience: "first_team",
      status: lit(ctx, "tact_video_sessions", "status") ?? "scheduled",
    }, S);
  }
  const setPiece = await ins(db, ctx, "tact_set_pieces", {
    name: "Corner routine — near post flick",
    set_piece_type: "corner",
    diagram_ref: "demo/setpieces/corner-near.pdf",
  }, S);
  void setPiece;
  await ins(db, ctx, "tact_decisions", {
    title: "Decision — adopt 4-3-3 as primary",
    context: "after MW5 review",
    decided_on: "2026-09-22",
    decision_maker_id: ctx.staff[0]?.id ?? null,
    status: lit(ctx, "tact_decisions", "status") ?? "decided",
  }, S);
}

// ---------------------------------------------------------------------------
// 4. Medical: injuries at different stages, clearances, suspensions, medp
// ---------------------------------------------------------------------------

async function seedMedical(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "medical";
  const physio = ctx.staff.find((s) => /physio/i.test(s.dept))?.id ?? ctx.staff[5]?.id;
  const doctor = ctx.staff.find((s) => /medical/i.test(s.dept))?.id ?? ctx.staff[4]?.id;
  const scientist = ctx.staff.find((s) => /scientist/i.test(s.dept))?.id ?? ctx.staff[6]?.id;

  // Injury 1: Tiago Mendes — hamstring, in rehabilitation.
  const inj1 = await ins(db, ctx, "injury_injuries", {
    player_id: byRole(ctx, "injured_rehab")?.id ?? ctx.players[1]?.id,
    occurred_on: "2026-09-06",
    location: "left_hamstring",
    classification_ref: "muscle_grade_2",
    status: lit(ctx, "injury_injuries", "status", [/rehabilitating/]) ?? "rehabilitating",
  }, S);
  if (inj1) {
    const iid = idOf(inj1);
    const pid = byRole(ctx, "injured_rehab")?.id;
    await ins(db, ctx, "injury_assessments", {
      injury_id: iid,
      scheduled_at: "2026-09-07T10:00:00Z",
      clinician_id: physio ?? null,
      status: lit(ctx, "injury_assessments", "status") ?? "completed",
    }, S);
    const rehab = await ins(db, ctx, "injury_rehab_plans", {
      injury_id: iid,
      title: "Hamstring rehab protocol",
      owner_id: physio ?? null,
      status: lit(ctx, "injury_rehab_plans", "status", [/active|in_progress|ongoing/i]) ?? "active",
    }, S);
    if (rehab) {
      const rid = idOf(rehab);
      for (let i = 0; i < 2; i++) {
        await ins(db, ctx, "injury_rehab_sessions", {
          rehab_plan_id: rid,
          scheduled_at: `2026-09-${10 + i * 2}T11:00:00Z`,
          status: i === 0
            ? (lit(ctx, "injury_rehab_sessions", "status", [/completed|done/i]) ?? "completed")
            : (lit(ctx, "injury_rehab_sessions", "status", [/scheduled|planned/i]) ?? "scheduled"),
        }, S, i);
      }
    }
    await ins(db, ctx, "injury_milestones", {
      injury_id: iid,
      title: "Partial team training",
      target_on: "2026-09-19",
      status: lit(ctx, "injury_milestones", "status", [/reached|completed|achieved/i]) ?? "reached",
    }, S);
    await ins(db, ctx, "injury_return_to_training", {
      injury_id: iid,
      stage: "modified_team_training",
      planned_on: "2026-09-26",
      status: lit(ctx, "injury_return_to_training", "status", [/scheduled|planned|pending/i]) ?? "scheduled",
    }, S);
    await ins(db, ctx, "injury_training_restrictions", {
      player_id: pid,
      injury_id: iid,
      permitted_activity: "no_sprint_no_contact",
      effective_from: "2026-09-07",
      effective_to: "2026-09-27",
      status: lit(ctx, "injury_training_restrictions", "status", [/active|in_place/i]) ?? "active",
    }, S);
    await ins(db, ctx, "injury_availability", {
      player_id: pid,
      availability_status: "unavailable",
      effective_from: "2026-09-07",
      expected_return_on: "2026-09-28",
      status: lit(ctx, "injury_availability", "status") ?? "active",
    }, S);
    await ins(db, ctx, "injury_clearances", {
      injury_id: iid,
      player_id: pid,
      status: lit(ctx, "injury_clearances", "status", [/pending|requested|awaiting/i]) ?? "pending",
    }, S);
    await ins(db, ctx, "injury_treatment_plans", {
      injury_id: iid,
      plan_ref: "demo/treatment/hamstring-protocol.pdf",
      owner_id: doctor ?? null,
      status: lit(ctx, "injury_treatment_plans", "status") ?? "active",
    }, S);
    await ins(db, ctx, "injury_staff_assignments", {
      injury_id: iid,
      staff_id: physio ?? null,
      responsibility: "rehab_lead",
      status: lit(ctx, "injury_staff_assignments", "status") ?? "assigned",
    }, S);
  }

  // Injury 2: Bruno Carvalho — knee, awaiting medical clearance.
  const inj2 = await ins(db, ctx, "injury_injuries", {
    player_id: byRole(ctx, "injured_clearance")?.id ?? ctx.players[2]?.id,
    occurred_on: "2026-09-10",
    location: "right_knee",
    classification_ref: "ligament_strain",
    status: lit(ctx, "injury_injuries", "status", [/assessing|reported|rehabilitating/]) ?? "assessing",
  }, S);
  if (inj2) {
    const iid = idOf(inj2);
    const pid = byRole(ctx, "injured_clearance")?.id;
    await ins(db, ctx, "injury_assessments", {
      injury_id: iid,
      scheduled_at: "2026-09-11T09:30:00Z",
      clinician_id: doctor ?? null,
      status: lit(ctx, "injury_assessments", "status") ?? "completed",
    }, S);
    await ins(db, ctx, "injury_clearances", {
      injury_id: iid,
      player_id: pid,
      status: lit(ctx, "injury_clearances", "status", [/pending|requested|awaiting/i]) ?? "pending",
    }, S);
    await ins(db, ctx, "medp_clearance_requests", {
      subject_id: pid,
      request_type: "return_to_play",
      requested_on: "2026-09-15",
      status: lit(ctx, "medp_clearance_requests", "status", [/pending|requested|open/i]) ?? "pending",
    }, S);
    await ins(db, ctx, "injury_availability", {
      player_id: pid,
      availability_status: "unavailable",
      effective_from: "2026-09-11",
      status: lit(ctx, "injury_availability", "status") ?? "active",
    }, S);
  }

  // Injury 3: Hugo Silva — ankle, modified training.
  const hugo = ctx.players.find((p) => p.name === "Hugo Silva") ?? ctx.players[14];
  const inj3 = await ins(db, ctx, "injury_injuries", {
    player_id: hugo?.id,
    occurred_on: "2026-09-13",
    location: "left_ankle",
    classification_ref: "sprain_grade_1",
    status: lit(ctx, "injury_injuries", "status", [/modified_training|rehabilitating/]) ?? "modified_training",
  }, S);
  if (inj3) {
    const iid = idOf(inj3);
    await ins(db, ctx, "injury_training_restrictions", {
      player_id: hugo?.id,
      injury_id: iid,
      permitted_activity: "no_contact",
      effective_from: "2026-09-14",
      status: lit(ctx, "injury_training_restrictions", "status", [/active/i]) ?? "active",
    }, S);
    await ins(db, ctx, "injury_availability", {
      player_id: hugo?.id,
      availability_status: "limited",
      effective_from: "2026-09-14",
      expected_return_on: "2026-09-24",
      status: lit(ctx, "injury_availability", "status") ?? "active",
    }, S);
  }

  // Period injury report (module-level report, not per-injury).
  await ins(db, ctx, "injury_reports", {
    title: "Injury report — September 2026",
    period_start: "2026-09-01",
    period_end: "2026-09-30",
    parameters: { demo: true },
    status: lit(ctx, "injury_reports", "status") ?? "published",
  }, S);

  // Suspension: Carlos Rocha — 2-match ban, active, linked to fixtures.
  const sus = await ins(db, ctx, "elig_suspensions", {
    player_id: byRole(ctx, "suspended")?.id ?? ctx.players[3]?.id,
    competition: "Demo Premier Division",
    competition_id: ctx.competitionId || null,
    reason: "straight_red_dissent",
    matches_banned: 2,
    starts_on: "2026-09-20",
    ends_on: "2026-10-04",
    status: lit(ctx, "elig_suspensions", "status", [/^active$/]) ?? "active",
  }, S);
  if (sus) {
    const sid = idOf(sus);
    const upcoming = ctx.fixtures.filter((f) => f.status === "scheduled").slice(0, 2);
    for (let i = 0; i < upcoming.length; i++) {
      await ins(db, ctx, "elig_suspension_matches", {
        suspension_id: sid,
        fixture_id: upcoming[i]!.id,
        served: i === 1,
      }, S, i);
    }
    if (upcoming[0]) {
      await ins(db, ctx, "elig_eligibility_checks", {
        fixture_id: upcoming[0].id,
        player_id: byRole(ctx, "suspended")?.id,
        result: "ineligible",
        status: lit(ctx, "elig_eligibility_checks", "status") ?? "flagged",
      }, S);
      await ins(db, ctx, "elig_squad_alerts", {
        fixture_id: upcoming[0].id,
        player_id: byRole(ctx, "suspended")?.id,
        alert_type: "suspension",
        status: lit(ctx, "elig_squad_alerts", "status", [/open|active/i]) ?? "open",
      }, S);
    }
    await ins(db, ctx, "elig_card_events", {
      player_id: byRole(ctx, "suspended")?.id,
      competition: "Demo Premier Division",
      card_type: "red",
      fixture_id: ctx.fixtures.find((f) => f.status === "played")?.id ?? null,
      occurred_on: "2026-09-13",
    }, S);
    await ins(db, ctx, "elig_appeals", {
      suspension_id: sid,
      deadline_on: "2026-09-25",
      filed_on: "2026-09-22",
      status: lit(ctx, "elig_appeals", "status", [/submitted|under_review/i]) ?? "submitted",
    }, S);
  }
  await ins(db, ctx, "elig_internal_restrictions", {
    player_id: byRole(ctx, "injured_rehab")?.id,
    restriction_type: "no_matchday",
    reason: "medical",
    starts_on: "2026-09-07",
    ends_on: "2026-09-28",
    status: lit(ctx, "elig_internal_restrictions", "status", [/active/i]) ?? "active",
    approval_status: lit(ctx, "elig_internal_restrictions", "approval_status", [/approved/i]) ?? "approved",
  }, S);
  const playedFix = ctx.fixtures.find((f) => f.status === "played");
  if (playedFix) {
    await ins(db, ctx, "elig_reports", {
      title: "Eligibility report — MW5",
      fixture_id: playedFix.id,
      status: lit(ctx, "elig_reports", "status") ?? "published",
    }, S);
  }

  // Medical performance coordination module records.
  await ins(db, ctx, "medp_appointments", {
    player_id: ctx.players[0]?.id,
    appointment_type: "routine_screening",
    scheduled_at: "2026-09-23T10:00:00Z",
    clinician_id: doctor ?? null,
    status: lit(ctx, "medp_appointments", "status", [/scheduled/i]) ?? "scheduled",
  }, S);
  await ins(db, ctx, "medp_staff_rosters", {
    staff_id: physio ?? null,
    shift_date: "2026-09-26",
    role: "matchday_physio",
  }, S);
  await ins(db, ctx, "medp_treatment_rooms", {
    room: "Treatment Room A",
    starts_at: "2026-09-20T08:00:00Z",
    ends_at: "2026-09-20T18:00:00Z",
    status: lit(ctx, "medp_treatment_rooms", "status") ?? "available",
  }, S);
  await ins(db, ctx, "medp_supplies", {
    item: "Medical tape",
    quantity: 20,
    reorder_level: 5,
  }, S);
  await ins(db, ctx, "medp_screening_schedules", {
    title: "Pre-season screening — September",
    scheduled_on: "2026-09-15",
    audience: "first_team",
    status: lit(ctx, "medp_screening_schedules", "status", [/scheduled|completed/i]) ?? "completed",
  }, S);
  await ins(db, ctx, "medp_coordination_tasks", {
    title: "Coordinate matchday medical cover MW6",
    due_on: "2026-09-26",
    status: lit(ctx, "medp_coordination_tasks", "status", [/open|pending/i]) ?? "open",
  }, S);
  if (ctx.fixtures.find((f) => f.status === "scheduled")) {
    await ins(db, ctx, "medp_matchday_cover", {
      fixture_id: ctx.fixtures.find((f) => f.status === "scheduled")!.id,
      staff_id: physio ?? null,
      coverage_type: "physio",
      status: lit(ctx, "medp_matchday_cover", "status") ?? "assigned",
    }, S);
  }
  await ins(db, ctx, "medp_availability_feed", {
    player_id: byRole(ctx, "injured_rehab")?.id,
    availability_status: "unavailable",
    source_ref: "injury-module",
    status: lit(ctx, "medp_availability_feed", "status") ?? "active",
  }, S);
  await ins(db, ctx, "medp_system_links", {
    external_system: "demo-ems",
    external_ref: "demo-link-001",
    player_id: ctx.players[0]?.id ?? null,
    status: lit(ctx, "medp_system_links", "status") ?? "active",
  }, S);
  void scientist;
}

// ---------------------------------------------------------------------------
// 5. Contracts, registrations, transfers
// ---------------------------------------------------------------------------

async function seedContracts(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "contracts";
  const creator = ctx.staff[0]?.id ?? null;

  // Expiring contract: Nuno Barros — ends within weeks.
  const exp = byRole(ctx, "contract_expiring");
  if (exp) {
    await ins(db, ctx, "ctr_contracts", {
      title: `Player contract — ${exp.name}`,
      player_id: exp.id,
      starts_on: "2025-07-01",
      expires_on: "2027-01-31",
      weekly_salary: 8000,
      currency: "EUR",
      status: lit(ctx, "ctr_contracts", "status", [/active|registered|confirmed/i]) ?? "active",
    }, S);
    // NOTE: `contracts`/`registrations` are academy-side tables whose
    // player_id references academy_players — squad contracts live in
    // ctr_contracts instead.
    await ins(db, ctx, "rel_contract_discussions", {
      player_id: exp.id,
      scheduled_at: "2026-10-01T15:00:00Z",
      status: lit(ctx, "rel_contract_discussions", "status", [/scheduled/i]) ?? "scheduled",
    }, S);
  }

  // Renewal in progress: Diogo Farias.
  const ren = byRole(ctx, "contract_renewal");
  if (ren) {
    const c = await ins(db, ctx, "ctr_contracts", {
      title: `Renewal contract — ${ren.name}`,
      player_id: ren.id,
      starts_on: "2026-07-01",
      expires_on: "2028-06-30",
      weekly_salary: 12000,
      currency: "EUR",
      status: lit(ctx, "ctr_contracts", "status", [/pending|negotiation|draft/i]) ?? "pending",
    }, S);
    if (c) {
      await ins(db, ctx, "ctr_renewals", {
        title: `Contract renewal — ${ren.name}`,
        contract_id: idOf(c),
        due_on: "2026-12-31",
        status: lit(ctx, "ctr_renewals", "status", [/in_progress|negotiation|pending/i]) ?? "in_progress",
      }, S);
      await ins(db, ctx, "ctr_negotiation_entries", {
        contract_id: idOf(c),
        notes: "Salary review meeting scheduled with player representatives.",
      }, S);
      await ins(db, ctx, "ppr_statements", {
        title: "Statement — contract renewal talks",
        status: lit(ctx, "ppr_statements", "status") ?? "draft",
      }, S);
    }
  }

  // New signing onboarding: Gonçalo Prata.
  const sign = byRole(ctx, "new_signing");
  if (sign) {
    const c = await ins(db, ctx, "ctr_contracts", {
      title: `New signing — ${sign.name}`,
      player_id: sign.id,
      starts_on: "2026-09-01",
      expires_on: "2029-06-30",
      signing_bonus: 500000,
      weekly_salary: 15000,
      currency: "EUR",
      status: lit(ctx, "ctr_contracts", "status", [/pending|awaiting|draft/i]) ?? "pending",
    }, S);
    if (c) {
      await ins(db, ctx, "ctr_obligations", {
        title: "Medical examination",
        contract_id: idOf(c),
        obligation_type: "medical",
        due_on: "2026-09-25",
        status: lit(ctx, "ctr_obligations", "status", [/pending|open/i]) ?? "pending",
      }, S);
      await ins(db, ctx, "ctr_obligations", {
        title: "Registration submission",
        contract_id: idOf(c),
        obligation_type: "registration",
        due_on: "2026-09-30",
        status: lit(ctx, "ctr_obligations", "status", [/pending|open/i]) ?? "pending",
      }, S, 1);
      await ins(db, ctx, "squad_onboarding_tasks", {
        player_id: sign.id,
        department: "football_operations",
        title: "Complete onboarding — kit, medical, registration",
        status: lit(ctx, "squad_onboarding_tasks", "status", [/pending|open|incomplete/i]) ?? "pending",
      }, S);
      await ins(db, ctx, "hr_onboarding_tasks", {
        staff_id: ctx.staff[9]?.id ?? null,
        title: "Player onboarding logistics — Gonçalo Prata",
        due_on: "2026-09-30",
        status: lit(ctx, "hr_onboarding_tasks", "status") ?? "pending",
      }, S);
      await ins(db, ctx, "ctr_work_permits", {
        title: `Work permit — ${sign.name}`,
        player_id: sign.id,
        permit_type: "eu_worker",
        status: lit(ctx, "ctr_work_permits", "status", [/pending|applied|in_progress/i]) ?? "pending",
      }, S);
    }
  }

  // Incomplete registration scenario lives on the squad side via
  // ctr_registrations (registrations.player_id -> academy_players).
  const reg = byRole(ctx, "registration_pending");
  if (reg) {
    await ins(db, ctx, "ctr_registrations", {
      title: `Competition registration — ${reg.name}`,
      player_id: reg.id,
      competition: "Demo Premier Division",
      season: "2026/27",
      status: lit(ctx, "ctr_registrations", "status", [/pending|submitted|incomplete/i]) ?? "pending",
    }, S);
    await ins(db, ctx, "comp_competition_registrations", {
      competition: "Demo Premier Division",
      season: "2026/27",
      status: lit(ctx, "comp_competition_registrations", "status", [/open|in_progress/i]) ?? "open",
    }, S);
    // Academy-side registration kept incomplete for workflow testing.
    const apReg = ctx.academyPlayers.find((a) => a.scenario === "guardian_pending");
    if (apReg) {
      await ins(db, ctx, "registrations", {
        player_id: apReg.id,
        season: "2026/27",
        category: "academy",
        fee_status: lit(ctx, "registrations", "fee_status", [/unpaid|paid/i]) ?? "unpaid",
        status: lit(ctx, "registrations", "status", [/under_review|submitted/i]) ?? "under_review",
        competition_id: "Demo Premier Division",
        details: { demo: true, missing: ["guardian_consent", "medical_certificate"] },
      }, S);
    }
  }

  // Registration + contract for the available captain (control case).
  const avail = byRole(ctx, "available");
  if (avail) {
    await ins(db, ctx, "ctr_contracts", {
      title: `Player contract — ${avail.name}`,
      player_id: avail.id,
      starts_on: "2026-07-01",
      expires_on: "2028-06-30",
      weekly_salary: 10000,
      currency: "EUR",
      status: lit(ctx, "ctr_contracts", "status", [/active/i]) ?? "active",
    }, S);
    // registrations.player_id -> academy_players; approved academy reg.
    const apOk = ctx.academyPlayers.find((a) => a.scenario !== "guardian_pending");
    if (apOk) {
      await ins(db, ctx, "registrations", {
        player_id: apOk.id,
        season: "2026/27",
        category: "academy",
        fee_status: lit(ctx, "registrations", "fee_status", [/paid|waived/i]) ?? "paid",
        status: lit(ctx, "registrations", "status", [/approved|under_review/i]) ?? "approved",
        competition_id: "Demo Premier Division",
        approved_by: creator,
        approved_at: "2026-07-15T10:00:00Z",
      }, S);
    }
    await ins(db, ctx, "ctr_registrations", {
      title: `Competition registration — ${avail.name}`,
      player_id: avail.id,
      competition: "Demo Premier Division",
      status: lit(ctx, "ctr_registrations", "status", [/registered|approved|complete/i]) ?? "registered",
    }, S);
  }

  // Transfer pipeline + agent + windows.
  await ins(db, ctx, "ctr_transfer_windows", {
    title: "Summer 2027 Window",
    opens_on: "2027-06-01",
    closes_on: "2027-08-31",
    status: lit(ctx, "ctr_transfer_windows", "status") ?? "upcoming",
  }, S);
  const agent = await ins(db, ctx, "ctr_agents", {
    title: "Demo Sports Group",
    agency: "Demo Sports Group",
    status: lit(ctx, "ctr_agents", "status") ?? "active",
  }, S);
  const transfer = await ins(db, ctx, "ctr_transfers", {
    title: "Inbound target — RW cover",
    player_id: ctx.players[20]?.id ?? null,
    other_club: "Demo Liga Side",
    direction: "inbound",
    window_id: null,
    transfer_fee: 2500000,
    currency: "EUR",
    status: lit(ctx, "ctr_transfers", "status", [/scouting|negotiation|identified|pipeline/i]) ?? "identified",
  }, S);
  if (transfer) {
    await ins(db, ctx, "ctr_negotiation_entries", {
      transfer_id: idOf(transfer),
      actor_user_id: ctx.staff[7]?.id ?? null,
      notes: "Initial contact made via agency; awaiting club response.",
    }, S);
  }
  await ins(db, ctx, "ctr_loans", {
    title: "Loan outbound — ST cover",
    player_id: ctx.players[21]?.id ?? null,
    other_club: "Demo Affiliate",
    starts_on: "2027-01-01",
    ends_on: "2027-06-30",
    status: lit(ctx, "ctr_loans", "status", [/available|open|negotiating/i]) ?? "available",
  }, S);
  await ins(db, ctx, "ctr_work_permits", {
    title: `Work permit — ${ctx.players[4]?.name ?? "player"}`,
    player_id: ctx.players[4]?.id ?? null,
    permit_type: "non_eu",
    jurisdiction: "Portugal",
    status: lit(ctx, "ctr_work_permits", "status", [/pending|applied|in_progress/i]) ?? "pending",
  }, S);
  void agent;

  // Academy contracts for three academy players.
  for (const ap of ctx.academyPlayers.slice(0, 3)) {
    await ins(db, ctx, "contracts", {
      player_id: ap.id,
      contract_type: "academy",
      title: `Academy contract — ${ap.name}`,
      status: lit(ctx, "contracts", "status") ?? "active",
      start_date: "2026-07-01",
      end_date: "2028-06-30",
      created_by: creator,
    }, S);
  }
}

// ---------------------------------------------------------------------------
// 6. Finance
// ---------------------------------------------------------------------------

async function seedFinance(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "finance";
  const footballDept = ctx.departments.get("Football Operations");
  const requester = ctx.staff.find((s) => /commercial/i.test(s.dept))?.id
    ?? ctx.staff.find((s) => /operations/i.test(s.dept))?.id
    ?? ctx.staff[12]?.id;

  const supplierNames = ["DemoKit Sports", "DemoMed Supplies", "DemoTravel Agents"];
  for (let i = 0; i < supplierNames.length; i++) {
    const row = await ins(db, ctx, "fin_suppliers", {
      name: supplierNames[i]!,
      category: ["kit", "medical", "travel"][i]!,
      contact_name: `Sales Rep ${i + 1}`,
      contact_email: `orders@supplier${i + 1}.example.invalid`,
      status: lit(ctx, "fin_suppliers", "status") ?? "active",
    }, S, i);
    if (row) ctx.supplierIds.push(idOf(row));
  }

  const budget = await ins(db, ctx, "fin_budgets", {
    department_id: footballDept ?? null,
    name: "2026/27 Football Operations Budget",
    fiscal_year: "2026/27",
    amount: 2500000,
    currency: "EUR",
    status: lit(ctx, "fin_budgets", "status", [/approved|active/i]) ?? "approved",
  }, S);
  if (budget) {
    ctx.budgetId = idOf(budget);
    const bid = idOf(budget);
    const lines: [string, number][] = [
      ["Player wages", 1400000],
      ["Transfers & agents", 500000],
      ["Matchday operations", 180000],
      ["Medical & performance", 220000],
      ["Facilities & pitch maintenance", 120000],
    ];
    for (let i = 0; i < lines.length; i++) {
      const [category, amount] = lines[i]!;
      await ins(db, ctx, "fin_budget_lines", {
        budget_id: bid,
        category,
        planned_amount: amount,
      }, S, i);
    }
  }
  await ins(db, ctx, "season_budget_plans", {
    title: "Season budget plan 2026/27",
    season_id: ctx.seasonId || null,
    department_id: footballDept ?? null,
    amount: 2500000,
    status: lit(ctx, "season_budget_plans", "status") ?? "approved",
  }, S);

  // Purchase requests: approved, pending(submitted), rejected, ordered.
  const prDefs: [string, number, string][] = [
    ["Matchday kit refresh — 30 kits", 18500, "approved"],
    ["GPS vests x10", 24000, "submitted"],
    ["Stadium LED ribbon boards upgrade", 95000, "rejected"],
    ["Medical equipment — cryotherapy unit", 42000, "ordered"],
  ];
  for (let i = 0; i < prDefs.length; i++) {
    const [title, amount, want] = prDefs[i]!;
    const row = await ins(db, ctx, "fin_purchase_requests", {
      title,
      amount,
      currency: "EUR",
      requester_id: requester ?? null,
      budget_id: ctx.budgetId || null,
      status: lit(ctx, "fin_purchase_requests", "status", [new RegExp(want, "i")]) ?? want,
    }, S, i);
    if (row && want === "approved") {
      await ins(db, ctx, "shared_approvals", {
        title: `Approve: ${title}`,
        status: lit(ctx, "shared_approvals", "status", [/approved|decided/i]) ?? "approved",
        requested_by_user_id: requester ?? null,
        decided_by_user_id: ctx.staff[0]?.id ?? null,
        decided_at: "2026-09-10T12:00:00Z",
        source_module: "finance-budgets-club-expenditure",
        source_ref: idOf(row),
      }, S, i);
    }
  }

  // Invoices + payments + expenditures.
  for (let i = 0; i < 2; i++) {
    const inv = await ins(db, ctx, "fin_invoices", {
      supplier_id: ctx.supplierIds[i % ctx.supplierIds.length] ?? null,
      invoice_ref: `INV-2026-${100 + i}`,
      amount: 12000 + i * 8000,
      amount_paid: i === 0 ? 12000 : 0,
      currency: "EUR",
      due_on: i === 0 ? "2026-08-30" : "2026-10-15",
      status: i === 0
        ? (lit(ctx, "fin_invoices", "status", [/paid|settled/i]) ?? "paid")
        : (lit(ctx, "fin_invoices", "status", [/pending|received|approved/i]) ?? "pending"),
    }, S, i);
    if (inv && i === 0) {
      await ins(db, ctx, "fin_payments", {
        invoice_id: idOf(inv),
        amount: 12000,
        currency: "EUR",
        paid_on: "2026-08-28",
        method: "bank_transfer",
        recorded_by: requester ?? null,
        status: lit(ctx, "fin_payments", "status", [/completed|paid/i]) ?? "completed",
      }, S);
    }
    await ins(db, ctx, "fin_expenditures", {
      category: i === 0 ? "facilities" : "scouting",
      description: undefined,
      amount: 8000 + i * 5000,
      incurred_on: "2026-09-05",
      budget_id: ctx.budgetId || null,
      matchweek_ref: "MW4",
    }, S, i);
  }
  const expReport = await ins(db, ctx, "fin_expense_reports", {
    title: "September expense report — coaching staff",
    submitter_id: ctx.staff[3]?.id ?? null,
    total: 2450,
    currency: "EUR",
    status: lit(ctx, "fin_expense_reports", "status") ?? "submitted",
  }, S);
  await ins(db, ctx, "fin_financial_reports", {
    title: "August 2026 management accounts",
    period_start: "2026-08-01",
    period_end: "2026-08-31",
    parameters: { demo: true },
    status: lit(ctx, "fin_financial_reports", "status") ?? "published",
  }, S);
  await ins(db, ctx, "fin_fine_fund_ledger", {
    entry_type: "contribution",
    amount: 500,
    purpose: "Fine fund — community contribution",
  }, S);
  await ins(db, ctx, "fin_expense_reimbursements", {
    expense_report_id: idOf(expReport),
    amount: 320,
    currency: "EUR",
    paid_on: "2026-09-20",
    method: "bank_transfer",
    recorded_by: requester ?? null,
    status: lit(ctx, "fin_expense_reimbursements", "status", [/completed|paid|pending/i]) ?? "pending",
  }, S);
}

// ---------------------------------------------------------------------------
// 7. Recruitment & scouting
// ---------------------------------------------------------------------------

async function seedRecruitment(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "recruitment";
  const scout = ctx.staff.find((s) => /scout/i.test(s.dept))?.id
    ?? ctx.staff.find((s) => /recruit/i.test(s.dept))?.id
    ?? ctx.staff[7]?.id;

  // Evaluation template + attributes. The generic filler cannot satisfy
  // the weight (0-10) and rating (1-10) CHECK constraints, so the
  // scenario layer owns templates, attributes, report ratings, video
  // assets and clips (all listed in SKIP_TABLES in service.ts).
  const evalTemplate = await ins(db, ctx, "recruit_scout_evaluation_templates", {
    position_key: "ST",
    name: "Striker Evaluation Template",
    version: 1,
    description: "Standard evaluation rubric for forward targets.",
    is_active: true,
    is_system: false,
    created_by: scout ?? null,
  }, S);
  const evalTemplateId = idOf(evalTemplate);
  const attrDefs: [string, string, string, number, boolean][] = [
    // [attribute_key, name, category, weight, is_required]
    ["first_touch", "First Touch", "technical", 1.5, true],
    ["finishing", "Finishing", "technical", 2.0, true],
    ["off_ball_movement", "Off-the-ball Movement", "tactical", 1.5, false],
    ["passing", "Passing", "technical", 1.0, false],
    ["physical", "Physical Attributes", "physical", 1.0, false],
    ["potential", "Potential", "mental", 1.0, false],
  ];
  const evalAttrs: { id: string; key: string; name: string; category: string; weight: number }[] = [];
  for (let i = 0; i < attrDefs.length; i++) {
    const [key, name, category, weight, required] = attrDefs[i]!;
    const row = await ins(db, ctx, "recruit_scout_evaluation_attributes", {
      template_id: evalTemplateId || null,
      attribute_key: key,
      name,
      category,
      weight,
      sort_order: i,
      is_required: required,
    }, S, i);
    if (row) {
      evalAttrs.push({
        id: idOf(row),
        key,
        name,
        category,
        weight,
      });
    }
  }

  // recruit_targets.title is the player's display name (the Add
  // player form labels it "Player name"), so seed real names rather
  // than descriptive placeholders.
  const targetDefs: [string, string, string][] = [
    ["Bruno Carvalho", "CB", "Liga Portugal 2"],
    ["Youssef El Amrani", "ST", "National U21"],
    ["Luka Bergström", "GK", "Free agent"],
    ["Malik Diallo", "RW", "Academy"],
    ["Santiago Vega", "CM", "Nordic league"],
  ];
  const targetIds: string[] = [];
  const reportIds: string[] = [];
  for (let i = 0; i < targetDefs.length; i++) {
    const [title, pos, club] = targetDefs[i]!;
    const row = await ins(db, ctx, "recruit_targets", {
      title,
      position: pos,
      current_club: club,
      status: lit(ctx, "recruit_targets", "status", [/identified|scouting|active|pipeline/i]) ?? "scouting",
    }, S, i);
    if (row) targetIds.push(idOf(row));
  }

  for (let i = 0; i < 2; i++) {
    const sl = await ins(db, ctx, "recruit_shortlists", {
      title: `Shortlist — ${i === 0 ? "Centre-back cover" : "Attacking depth"}`,
      position: i === 0 ? "CB" : "RW",
      requirements: "First-team ready, available January",
      status: lit(ctx, "recruit_shortlists", "status", [/active|open/i]) ?? "active",
    }, S, i);
    void sl;
    for (let j = 0; j < 2; j++) {
      const t = targetIds[(i * 2 + j) % targetIds.length];
      if (t) {
        await ins(db, ctx, "recruit_scouting_assignments", {
          title: `Scout assignment — target ${i * 2 + j + 1}`,
          scout_id: scout ?? null,
          target_id: t,
          due_on: "2026-10-15",
          status: lit(ctx, "recruit_scouting_assignments", "status") ?? "assigned",
        }, S, j);
        const report = await ins(db, ctx, "recruit_scouting_reports", {
          title: `Scouting report — target ${i * 2 + j + 1}`,
          target_id: t,
          author_id: scout ?? null,
          technical: "Good technical base; needs tactical coaching.",
          tactical: "Reads game well in transition.",
          summary: "Promising profile; recommend trial.",
          status: lit(ctx, "recruit_scouting_reports", "status") ?? "submitted",
          template_id: evalTemplateId || null,
          template_version: evalTemplateId ? 1 : null,
          template_position_key: evalTemplateId ? "ST" : null,
          first_touch: 7 + ((i + j) % 3),
          passing: 6 + ((i + j) % 4),
          finishing: 7 + j,
          tactical_understanding: 6 + i,
          physical: 7,
          mental: 8,
          positional_suitability: 7 + i,
          potential: 8,
          strengths: "Clinical finishing; good movement in behind.",
          weaknesses: "Needs to improve hold-up play under pressure.",
          recommendation: "recommend",
          confidence: "medium",
          submitted_at: "2026-09-20T15:00:00Z",
          evaluation_complete: evalAttrs.length > 0,
        }, S, j);
        if (report) reportIds.push(idOf(report));
      }
    }
  }

  // Approval pending + approved.
  await ins(db, ctx, "recruit_approvals", {
    title: "Approve scouting trip — Spain",
    target_id: targetIds[0] ?? null,
    approver_id: scout ?? null,
    status: lit(ctx, "recruit_approvals", "status", [/pending|submitted|awaiting/i]) ?? "pending",
  }, S);
  await ins(db, ctx, "recruit_approvals", {
    title: "Approve trial — RW target",
    target_id: targetIds[3] ?? null,
    approver_id: ctx.staff[0]?.id ?? null,
    decided_at: "2026-09-12T09:00:00Z",
    status: lit(ctx, "recruit_approvals", "status", [/approved|decided/i]) ?? "approved",
  }, S, 1);
  const trial = await ins(db, ctx, "recruit_trials", {
    title: "Trial — RW target vs Reserves",
    target_id: targetIds[3] ?? null,
    starts_on: "2026-10-03",
    ends_on: "2026-10-03",
    status: lit(ctx, "recruit_trials", "status", [/scheduled|confirmed/i]) ?? "scheduled",
  }, S);
  const openTrial = await ins(db, ctx, "trials", {
    applicant_name: "Demo Trialist One",
    applicant_email: "trialist1@example.invalid",
    date_of_birth: "2007-04-10",
    position: "CM",
    status: lit(ctx, "trials", "status", [/open|scheduled|received/i]) ?? "open",
    scheduled_at: "2026-10-05T10:00:00Z",
  }, S);
  if (trial && openTrial) {
    await ins(db, ctx, "trial_feedback", {
      trial_id: idOf(openTrial),
      assessor_id: ctx.staff[0]?.id ?? null,
      scores: { technical: 7, tactical: 6, physical: 7 },
      notes: "Strong first touch; trial feedback recorded.",
      source: lit(ctx, "trial_feedback", "source", [/coach|scout/i]) ?? "coach",
    }, S);
  }

  await ins(db, ctx, "recruit_medical_requests", {
    title: "Medical request — ST target",
    target_id: targetIds[1] ?? null,
    scheduled_at: "2026-10-01T10:00:00Z",
    status: lit(ctx, "recruit_medical_requests", "status", [/requested|pending|scheduled/i]) ?? "requested",
  }, S);
  await ins(db, ctx, "recruit_due_diligence", {
    title: "Due diligence — CB target contract",
    target_id: targetIds[0] ?? null,
    findings: "Contract expires June 2027; release clause €2m.",
    status: lit(ctx, "recruit_due_diligence", "status", [/in_progress|pending|completed/i]) ?? "in_progress",
  }, S);
  await ins(db, ctx, "recruit_meetings", {
    title: "Recruitment review — September",
    starts_at: "2026-09-25T14:00:00Z",
    status: lit(ctx, "recruit_meetings", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "recruit_reports", {
    title: "Scouting report — September window",
    period: "2026-09",
    status: lit(ctx, "recruit_reports", "status") ?? "published",
  }, S);

  // Video assets + clips. external_link rows mirror what the Google
  // Drive permission test needs; clips carry explicit start/end so the
  // end_ms > start_ms CHECK always holds.
  const videoDefs: [string, string, string, string, string | null][] = [
    // [title, video_source, external_url, provider, provider_file_id]
    ["Match footage — ST target vs Demo Liga Side", "external_link",
      "https://drive.google.com/file/d/1hiHbLRnsELO8k6FEbU6IaVEoLtBmb7-1/view?usp=drive_link",
      "google-drive", "1hiHbLRnsELO8k6FEbU6IaVEoLtBmb7-1"],
    ["Training clip — ST target finishing drills", "provider_embed",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube", "dQw4w9WgXcQ"],
  ];
  const clipEvents: [string, number, number][] = [
    // [event_category, start_ms, end_ms]
    ["finishing", 754_000, 812_000],
    ["movement", 1_240_000, 1_298_000],
    ["passing", 1_980_000, 2_031_000],
  ];
  for (let i = 0; i < videoDefs.length; i++) {
    const [vTitle, vSource, vUrl, vProvider, vFileId] = videoDefs[i]!;
    const asset = await ins(db, ctx, "recruit_scout_video_assets", {
      title: vTitle,
      video_source: vSource,
      external_url: vUrl,
      provider: vProvider,
      provider_file_id: vFileId,
      target_id: targetIds[i % targetIds.length] ?? null,
      opponent: "Demo Liga Side",
      competition: "Demo Premier Division",
      match_date: "2026-09-14",
      duration_ms: 5_400_000,
      created_by: scout ?? null,
    }, S, i);
    const videoId = idOf(asset);
    if (!videoId) continue;
    for (let j = 0; j < clipEvents.length; j++) {
      const [category, startMs, endMs] = clipEvents[j]!;
      await ins(db, ctx, "recruit_scout_video_clips", {
        video_id: videoId,
        target_id: targetIds[(i + j) % targetIds.length] ?? null,
        start_ms: startMs,
        end_ms: endMs,
        title: `${category} clip ${j + 1} — ${vTitle}`,
        event_category: category,
        description: `Demo clip covering ${category} for scouting review.`,
        created_by: scout ?? null,
      }, S, j);
      await ins(db, ctx, "recruit_scout_video_observations", {
        video_id: videoId,
        target_id: targetIds[(i + j) % targetIds.length] ?? null,
        report_id: reportIds[(i + j) % reportIds.length] || null,
        author_id: scout ?? null,
        timestamp_ms: startMs,
        event_type: category,
        assessment: j === 0 ? "positive" : "neutral",
        notes: `Demo observation tagged ${category}.`,
      }, S, j);
    }
  }

  // Per-attribute ratings for each scouting report, mirroring what the
  // evaluation UI writes when a scout completes a template.
  for (let r = 0; r < reportIds.length; r++) {
    const reportId = reportIds[r]!;
    for (let a = 0; a < evalAttrs.length; a++) {
      const attr = evalAttrs[a]!;
      await ins(db, ctx, "recruit_scout_report_attribute_ratings", {
        report_id: reportId,
        template_attribute_id: attr.id || null,
        attribute_key: attr.key,
        attribute_name: attr.name,
        category: attr.category,
        weight: attr.weight,
        rating: 5 + ((r + a) % 5),
        comment: "Demo rating from seeded evaluation.",
      }, S, a);
    }
  }
}

// ---------------------------------------------------------------------------
// 8. Facilities
// ---------------------------------------------------------------------------

async function seedFacilities(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "facilities";
  const facDefs: [string, string][] = [
    ["Demo Stadium", "stadium"],
    ["Demo Performance Centre — Pitch A", "training_pitch"],
    ["Demo Performance Centre — Pitch B", "training_pitch"],
    ["Demo Gym", "gym"],
    ["Demo Medical Centre", "medical"],
    ["Demo Club Offices", "office"],
  ];
  const facIds: string[] = [];
  for (let i = 0; i < facDefs.length; i++) {
    const [name, type] = facDefs[i]!;
    const row = await ins(db, ctx, "fac_facilities", {
      name,
      facility_type: type,
      location: "Demo City",
      status: lit(ctx, "fac_facilities", "status", [/operational|active/i]) ?? "operational",
    }, S, i);
    if (row) {
      facIds.push(idOf(row));
      if (name === "Demo Stadium") ctx.stadiumFacilityId = idOf(row);
      if (name.includes("Pitch A")) ctx.trainingFacilityId = idOf(row);
    }
  }

  // Bookings tied to fixtures (starts_at/ends_at are timestamptz).
  const playedFix = ctx.fixtures.filter((f) => f.status === "played").slice(0, 2);
  const upcomingFix = ctx.fixtures.filter((f) => f.status === "scheduled").slice(0, 3);
  for (let i = 0; i < playedFix.length; i++) {
    const f = playedFix[i]!;
    await ins(db, ctx, "fac_bookings", {
      facility_id: ctx.stadiumFacilityId || facIds[0] || null,
      title: `Matchday booking — ${f.label}`,
      starts_at: f.kickoff,
      ends_at: new Date(new Date(f.kickoff).getTime() + 4 * 3600000).toISOString(),
      status: lit(ctx, "fac_bookings", "status", [/completed|delivered|closed/i]) ?? "completed",
    }, S, i);
  }
  for (let i = 0; i < upcomingFix.length; i++) {
    const f = upcomingFix[i]!;
    await ins(db, ctx, "fac_bookings", {
      facility_id: f.home
        ? (ctx.stadiumFacilityId || facIds[0] || null)
        : (ctx.trainingFacilityId || facIds[1] || null),
      title: `Matchday/prep booking — ${f.label}`,
      starts_at: f.kickoff,
      ends_at: new Date(new Date(f.kickoff).getTime() + 4 * 3600000).toISOString(),
      status: lit(ctx, "fac_bookings", "status", [/confirmed|approved/i]) ?? "confirmed",
    }, S, i);
  }
  for (let i = 0; i < 4; i++) {
    const start = new Date(Date.UTC(2026, 8, 7 + i * 7, 9, 0)).toISOString();
    await ins(db, ctx, "fac_bookings", {
      facility_id: ctx.trainingFacilityId || facIds[1] || null,
      title: `Training block booking — week ${i + 1}`,
      starts_at: start,
      ends_at: new Date(new Date(start).getTime() + 3 * 3600000).toISOString(),
      status: lit(ctx, "fac_bookings", "status", [/confirmed/i]) ?? "confirmed",
    }, S, i);
  }

  for (let i = 0; i < facIds.length; i++) {
    await ins(db, ctx, "fac_assets", {
      name: `Asset — ${facDefs[i]![0]}`,
      asset_tag: `FA-${100 + i}`,
      category: facDefs[i]![1],
      location: "Demo City",
      status: lit(ctx, "fac_assets", "status") ?? "operational",
    }, S, i);
    await ins(db, ctx, "fac_maintenance_schedules", {
      facility_id: facIds[i]!,
      task: `Preventive maintenance — ${facDefs[i]![0]}`,
      next_due_on: "2026-11-01",
      status: lit(ctx, "fac_maintenance_schedules", "status") ?? "scheduled",
    }, S, i);
    await ins(db, ctx, "fac_inspections", {
      facility_id: facIds[i]!,
      inspection_type: "safety",
      inspected_on: "2026-09-05",
      result: "pass",
      status: lit(ctx, "fac_inspections", "status") ?? "completed",
    }, S, i);
  }
  await ins(db, ctx, "fac_repair_requests", {
    facility_id: ctx.trainingFacilityId || facIds[1] || null,
    title: "Repair goalpost netting — Pitch B",
    description: "Netting torn on north goal.",
    priority: "medium",
    status: lit(ctx, "fac_repair_requests", "status", [/submitted|open|pending/i]) ?? "submitted",
  }, S);
  await ins(db, ctx, "fac_incidents", {
    facility_id: ctx.stadiumFacilityId || facIds[0] || null,
    title: "Turnstile fault — Gate 2",
    description: "Turnstile intermittently failing during MW5.",
    occurred_at: "2026-09-13T15:00:00Z",
    status: lit(ctx, "fac_incidents", "status") ?? "reported",
  }, S);
  const contractor = await ins(db, ctx, "fac_contractors", {
    name: "Demo Facilities Ltd",
    trade: "maintenance",
    contact_name: "Demo Contractor",
    contact_email: "ops@demofacilities.example.invalid",
    status: lit(ctx, "fac_contractors", "status") ?? "active",
  }, S);
  void contractor;
  await ins(db, ctx, "fac_cleaning_schedules", {
    facility_id: ctx.stadiumFacilityId || facIds[0] || null,
    task: "Matchday cleaning",
    scheduled_for: "2026-09-26",
    status: lit(ctx, "fac_cleaning_schedules", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "fac_vehicles", {
    registration: "DEMO-01",
    vehicle_type: "minibus",
    next_service_on: "2026-12-01",
    status: lit(ctx, "fac_vehicles", "status") ?? "active",
  }, S);
}

// ---------------------------------------------------------------------------
// 9. Travel & accommodation (away trips for upcoming away fixtures)
// ---------------------------------------------------------------------------

async function seedTravel(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "travel";
  const away = ctx.fixtures.filter((f) => !f.home && f.status === "scheduled").slice(0, 2);

  const hotel = await ins(db, ctx, "accom_accommodations", {
    name: "Demo Grand Hotel",
    accommodation_type: "hotel",
    address: "1 Demo Street",
    city: "Demo City",
    status: lit(ctx, "accom_accommodations", "status") ?? "active",
  }, S);

  for (let i = 0; i < away.length; i++) {
    const f = away[i]!;
    const date = f.kickoff.slice(0, 10);
    const dest = f.label.replace(/^@\s*/, "").replace(/\s*\(.*$/, "");
    const trip = await ins(db, ctx, "logi_trips", {
      title: `Away trip — ${f.label}`,
      trip_type: "match",
      departs_at: `${date}T06:00:00Z`,
      returns_at: `${date}T23:30:00Z`,
      destination: dest,
      status: lit(ctx, "logi_trips", "status", [/planned|booked|confirmed/i]) ?? "booked",
    }, S, i);
    if (!trip) continue;
    const tid = idOf(trip);
    await ins(db, ctx, "logi_itineraries", {
      trip_id: tid,
      title: `Itinerary — ${f.label}`,
      items: JSON.stringify([{ time: "06:00", activity: "Depart for airport" }, { time: "19:00", activity: "Kickoff" }]),
      status: lit(ctx, "logi_itineraries", "status", [/published|draft/i]) ?? "published",
    }, S, i);
    await ins(db, ctx, "logi_bookings", {
      trip_id: tid,
      booking_type: "flight",
      provider: "Demo Air",
      reference: `DA-${100 + i}`,
      starts_at: `${date}T07:00:00Z`,
      status: lit(ctx, "logi_bookings", "status") ?? "confirmed",
    }, S, i);
    await ins(db, ctx, "logi_bookings", {
      trip_id: tid,
      booking_type: "hotel",
      provider: "Demo Grand Hotel",
      starts_at: `${date}T12:00:00Z`,
      status: lit(ctx, "logi_bookings", "status") ?? "confirmed",
    }, S, i + 1);
    await ins(db, ctx, "logi_travel_documents", {
      trip_id: tid,
      person_id: ctx.players[0]?.id,
      doc_type: "passport",
      status: lit(ctx, "logi_travel_documents", "status") ?? "verified",
    }, S, i);
    await ins(db, ctx, "logi_travel_safety_plans", {
      trip_id: tid,
      plan_ref: `demo/safety/${tid}.pdf`,
      status: lit(ctx, "logi_travel_safety_plans", "status") ?? "approved",
    }, S, i);
    await ins(db, ctx, "logi_transfers", {
      trip_id: tid,
      pickup_at: `${date}T09:30:00Z`,
      pickup_location: "Demo Stadium",
      vehicle_ref: "DEMO-01",
      status: lit(ctx, "logi_transfers", "status") ?? "booked",
    }, S, i);
    await ins(db, ctx, "logi_equipment_shipments", {
      trip_id: tid,
      description: "Kit bag + medical kit",
      status: lit(ctx, "logi_equipment_shipments", "status") ?? "booked",
    }, S, i);

    if (hotel) {
      const res = await ins(db, ctx, "accom_reservations", {
        accommodation_id: idOf(hotel),
        trip_id: tid,
        check_in: date,
        check_out: date,
        status: lit(ctx, "accom_reservations", "status", [/confirmed|booked/i]) ?? "confirmed",
      }, S, i);
      if (res) {
        for (let j = 0; j < 18; j++) {
          const personId =
            j < ctx.players.length ? ctx.players[j]!.id : ctx.staff[j - ctx.players.length]?.id;
          if (personId) {
            await ins(db, ctx, "accom_room_allocations", {
              reservation_id: idOf(res),
              person_id: personId,
              room_label: `${200 + i * 20 + (j % 10)}`,
            }, S, j);
          }
        }
      }
    }

    // Traveller manifest: squad + matchday staff.
    for (let j = 0; j < 20; j++) {
      const pid = j < ctx.players.length ? ctx.players[j]!.id : ctx.staff[j - ctx.players.length]?.id;
      if (pid) {
        await ins(db, ctx, "logi_traveller_manifest", {
          trip_id: tid,
          person_id: pid,
          person_type: j < ctx.players.length ? "player" : "staff",
          status: lit(ctx, "logi_traveller_manifest", "status") ?? "confirmed",
        }, S, j);
      }
    }
    await ins(db, ctx, "accom_family_travel", {
      person_id: ctx.players[0]?.id,
      family_member_name: "Family Member One",
      trip_id: tid,
      status: lit(ctx, "accom_family_travel", "status") ?? "registered",
    }, S, i);
    await ins(db, ctx, "accom_visa_applications", {
      person_id: ctx.players[4]?.id,
      visa_type: "schengen",
      submitted_on: "2026-09-10",
      status: lit(ctx, "accom_visa_applications", "status", [/approved|granted|pending/i]) ?? "approved",
    }, S, i);
  }

  // Relocation/housing support for the new signing.
  const sign = byRole(ctx, "new_signing");
  if (sign) {
    const rc = await ins(db, ctx, "accom_relocation_cases", {
      person_id: sign.id,
      person_type: "player",
      arrival_on: "2026-09-01",
      status: lit(ctx, "accom_relocation_cases", "status", [/in_progress|open/i]) ?? "in_progress",
    }, S);
    if (rc) {
      await ins(db, ctx, "accom_relocation_tasks", {
        case_id: idOf(rc),
        title: "Arrange temporary housing",
        due_on: "2026-09-05",
        status: lit(ctx, "accom_relocation_tasks", "status", [/completed|done/i]) ?? "completed",
      }, S);
      await ins(db, ctx, "accom_housing_support", {
        case_id: idOf(rc),
        description: "Hotel booking for first 2 weeks",
        status: lit(ctx, "accom_housing_support", "status") ?? "active",
      }, S, 1);
    }
  }
  const firstTrip = ctx.fixtures
    .filter((f) => !f.home && f.status === "scheduled")
    .map((f) => f.id)[0];
  void firstTrip;
  await ins(db, ctx, "logi_disruptions", {
    trip_id: undefined,
    description: "Demo disruption — flight schedule change under review",
    reported_at: "2026-09-20T08:00:00Z",
    status: lit(ctx, "logi_disruptions", "status", [/monitoring|open|reported/i]) ?? "monitoring",
  }, S);
}

// ---------------------------------------------------------------------------
// 10. HR operations
// ---------------------------------------------------------------------------

async function seedHr(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "hr";
  const footballDept = ctx.departments.get("Football Operations");
  const peopleDept = ctx.departments.get("People & Culture");

  for (let i = 0; i < ctx.staff.length; i++) {
    const st = ctx.staff[i]!;
    await ins(db, ctx, "hr_contracts", {
      staff_id: st.id,
      contract_type: "permanent",
      starts_on: "2025-07-01",
      ends_on: "2028-06-30",
      status: lit(ctx, "hr_contracts", "status", [/active/i]) ?? "active",
    }, S, i);
  }
  // Shifts over 2 weeks (Mon-Sat pattern). No status column exists.
  for (let i = 0; i < ctx.staff.length * 2; i++) {
    const st = ctx.staff[i % ctx.staff.length]!;
    const day = 7 + (i % 14);
    await ins(db, ctx, "hr_shifts", {
      staff_id: st.id,
      shift_date: `2026-09-${String(day).padStart(2, "0")}`,
      start_time: "08:00",
      end_time: "17:00",
    }, S, i);
  }
  await ins(db, ctx, "hr_leave_requests", {
    staff_id: ctx.staff[4]?.id ?? null,
    starts_on: "2026-10-05",
    ends_on: "2026-10-09",
    status: lit(ctx, "hr_leave_requests", "status", [/approved/i]) ?? "approved",
  }, S);
  await ins(db, ctx, "hr_leave_requests", {
    staff_id: ctx.staff[6]?.id ?? null,
    starts_on: "2026-11-02",
    ends_on: "2026-11-06",
    status: lit(ctx, "hr_leave_requests", "status", [/pending|submitted/i]) ?? "pending",
  }, S, 1);
  await ins(db, ctx, "hr_performance_reviews", {
    staff_id: ctx.staff[0]?.id ?? null,
    review_on: "2026-12-15",
    summary_ref: "demo/reviews/head-coach-midseason.pdf",
    status: lit(ctx, "hr_performance_reviews", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "hr_training_records", {
    staff_id: ctx.staff[5]?.id ?? null,
    course: "CPD — load management workshop",
    completed_on: "2026-09-12",
  }, S);
  await ins(db, ctx, "hr_grievances", {
    staff_id: ctx.staff[8]?.id ?? null,
    summary: "Demo grievance — scheduling clarity",
    status: lit(ctx, "hr_grievances", "status", [/open|submitted/i]) ?? "open",
  }, S);
  await ins(db, ctx, "hr_feedback", {
    staff_id: ctx.staff[1]?.id ?? null,
    summary: "Positive feedback — session planning",
  }, S);
  await ins(db, ctx, "hr_department_transfers", {
    staff_id: ctx.staff[11]?.id ?? null,
    from_department_id: ctx.departments.get("Media & Communications") ?? null,
    to_department_id: peopleDept ?? footballDept ?? null,
    effective_on: "2026-11-01",
    status: lit(ctx, "hr_department_transfers", "status", [/pending|requested/i]) ?? "pending",
  }, S);
  await ins(db, ctx, "hr_disciplinary_cases", {
    staff_id: ctx.staff[13]?.id ?? null,
    summary: "Demo disciplinary case — repeated lateness",
    opened_on: "2026-09-18",
    status: lit(ctx, "hr_disciplinary_cases", "status", [/open|investigating/i]) ?? "open",
  }, S);
  await ins(db, ctx, "hr_offboarding_tasks", {
    staff_id: ctx.staff[14]?.id ?? null,
    title: "Offboarding checklist — contract end",
    due_on: "2027-06-30",
    status: lit(ctx, "hr_offboarding_tasks", "status") ?? "pending",
  }, S);
  await ins(db, ctx, "hr_documents", {
    staff_id: ctx.staff[0]?.id ?? null,
    doc_type: "contract",
    file_ref: "demo/hr/contracts/head-coach.pdf",
  }, S);
}

// ---------------------------------------------------------------------------
// 11. Academy development
// ---------------------------------------------------------------------------

async function seedAcademy(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "academy";
  const coach = ctx.staff.find((s) => /coach/i.test(s.dept))?.id ?? ctx.staff[0]?.id;
  const acadCoach = ctx.academyCoachIds[0] ?? ctx.staff[0]?.id ?? null;
  const u21 = ctx.academyTeamIds[1] ?? ctx.academyTeamIds[0] ?? null;
  void u21;

  for (let i = 0; i < ctx.academyPlayers.length; i++) {
    const ap = ctx.academyPlayers[i]!;
    const plan = await ins(db, ctx, "development_plans", {
      player_id: ap.id,
      coach_id: acadCoach,
      title: `Development plan — ${ap.name}`,
      period_start: "2026-07-01",
      period_end: "2027-06-30",
      status: lit(ctx, "development_plans", "status", [/active/i]) ?? "active",
      created_by: coach ?? null,
    }, S, i);
    if (!plan) continue;
    const pid = idOf(plan);
    await ins(db, ctx, "development_goals", {
      plan_id: pid,
      player_id: ap.id,
      category: ap.scenario === "promotion_eligible" ? "progression" : "technical",
      title: ap.scenario === "promotion_eligible" ? "Promote to U21" : "Technical development",
      target_date: "2027-06-30",
      status: lit(ctx, "development_goals", "status") ?? "active",
      progress: ap.scenario === "promotion_eligible" ? 80 : 40,
    }, S, i);
    if (i % 3 === 0) {
      await ins(db, ctx, "development_reviews", {
        plan_id: pid,
        reviewer_id: coach ?? null,
        review_date: "2026-09-15",
        summary: `Term review — ${ap.name}`,
        strengths: JSON.stringify(["work_rate", "attitude"]),
        areas_for_development: JSON.stringify(["final_third", "defensive_transition"]),
        next_steps: JSON.stringify(["increase match exposure"]),
        status: lit(ctx, "development_reviews", "status") ?? "completed",
      }, S, i);
    }
    if (i % 2 === 0) {
      await ins(db, ctx, "assessments", {
        player_id: ap.id,
        template_id: null,
        assessor_id: coach ?? null,
        assessment_date: "2026-09-01",
        status: lit(ctx, "assessments", "status") ?? "completed",
      }, S, i);
    }
    if (ap.scenario === "promotion_eligible") {
      await ins(db, ctx, "player_placements", {
        player_id: ap.id,
        placement_type: "development",
        host_organization: "Demo FC",
        start_date: "2026-09-01",
        status: lit(ctx, "player_placements", "status", [/proposed|approved|active/i]) ?? "proposed",
      }, S);
      const pathway = await ins(db, ctx, "pathways", {
        name: `Pro pathway — ${ap.name}`,
        description: "Academy to first-team progression route.",
        stages: JSON.stringify(["U18", "U21", "First Team"]),
        active: true,
      }, S);
      if (pathway) {
        await ins(db, ctx, "player_transitions", {
          player_id: ap.id,
          pathway_id: idOf(pathway),
          from_stage: "U18",
          to_stage: "U21",
          status: lit(ctx, "player_transitions", "status", [/in_progress|pending|approved/i]) ?? "in_progress",
          rationale: "Consistent development; ready for higher age group.",
          effective_date: "2027-01-01",
        }, S);
      }
      await ins(db, ctx, "scholarships", {
        player_id: ap.id,
        name: "Academy scholarship 2026/27",
        amount: 5000,
        currency: "EUR",
        status: lit(ctx, "scholarships", "status") ?? "active",
        period_start: "2026-07-01",
        period_end: "2027-06-30",
      }, S);
      await ins(db, ctx, "coach_development_objectives", {
        player_id: ap.id,
        objective: "Ready for first-team exposure",
        review_on: "2026-12-01",
        status: lit(ctx, "coach_development_objectives", "status") ?? "active",
      }, S);
    }
    if (ap.scenario === "guardian_pending") {
      await ins(db, ctx, "welf_support_requests", {
        player_id: ap.id,
        request_type: "guardian_consent_followup",
        status: lit(ctx, "welf_support_requests", "status", [/open/i]) ?? "open",
      }, S);
    }
    if (i % 2 === 0) {
      await ins(db, ctx, "education_commitments", {
        player_id: ap.id,
        institution_name: "Demo Academy School",
        enrollment_status: lit(ctx, "education_commitments", "enrollment_status", [/enrolled|pending/i]) ?? "enrolled",
        status: lit(ctx, "education_commitments", "status", [/active|completed/i]) ?? "active",
      }, S, i);
    }
  }

  // Academy staff/coach records.
  if (ctx.academyCoachIds[0]) {
    await ins(db, ctx, "coach_qualifications", {
      coach_id: ctx.academyCoachIds[0],
      qualification: "UEFA A Licence",
      level: "A",
      issuing_body: "UEFA",
      verified: true,
    }, S);
    const prog = await ins(db, ctx, "coach_training_programmes", {
      title: "U18 seasonal programme",
      start_on: "2026-07-01",
      end_on: "2027-06-30",
      matchweek_ref: "season",
      status: lit(ctx, "coach_training_programmes", "status") ?? "active",
    }, S);
    void prog;
    await ins(db, ctx, "coach_training_groups", {
      name: "U18 attacking unit",
      coach_id: ctx.academyCoachIds[0],
      description: "Forwards + attacking mids.",
      status: lit(ctx, "coach_training_groups", "status") ?? "active",
    }, S);
    await ins(db, ctx, "coach_drills", {
      name: "Rondo 4v2 — possession",
      category: "possession",
      description: "High-tempo rondo with counter-pressing.",
      status: lit(ctx, "coach_drills", "status") ?? "active",
    }, S);
    if (ctx.academyTeamIds[0]) {
      await ins(db, ctx, "coach_team_assignments", {
        coach_id: ctx.academyCoachIds[0],
        team_id: ctx.academyTeamIds[0],
        role: "head_coach",
        started_at: "2026-07-01",
      }, S);
    }
  }
  await ins(db, ctx, "academy_events", {
    title: "Academy open day — October",
    event_type: "open_day",
    starts_at: "2026-10-11T10:00:00Z",
    ends_at: "2026-10-11T14:00:00Z",
    status: lit(ctx, "academy_events", "status", [/scheduled|planned/i]) ?? "scheduled",
  }, S);
}

// ---------------------------------------------------------------------------
// 12. Governance, compliance, risk
// ---------------------------------------------------------------------------

async function seedGovernance(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "governance";

  const pol = await ins(db, ctx, "gov_policies", {
    title: "Finance Controls Policy",
    version: "1.0",
    owner_id: ctx.staff[0]?.id ?? null,
    review_on: "2027-06-30",
    status: lit(ctx, "gov_policies", "status", [/active|approved/i]) ?? "active",
  }, S);
  const unit = await ins(db, ctx, "gov_organisation_units", {
    name: "Football Department",
    unit_type: "department",
    status: lit(ctx, "gov_organisation_units", "status") ?? "active",
  }, S);
  const role = await ins(db, ctx, "gov_roles", {
    title: "Board Member",
    unit_id: idOf(unit) || null,
    responsibilities: "Governance oversight",
    status: lit(ctx, "gov_roles", "status") ?? "active",
  }, S);
  if (role) {
    for (let i = 0; i < 3; i++) {
      await ins(db, ctx, "gov_role_assignments", {
        role_id: idOf(role),
        person_id: ctx.staff[i]?.id ?? null,
        starts_on: "2026-07-01",
        status: lit(ctx, "gov_role_assignments", "status") ?? "active",
      }, S, i);
    }
  }
  if (pol) {
    await ins(db, ctx, "ethics_acknowledgements", {
      policy_id: idOf(pol),
      person_id: ctx.staff[0]?.id ?? null,
      acknowledged_at: "2026-07-15T10:00:00Z",
    }, S);
    await ins(db, ctx, "ethics_declarations", {
      declarant_id: ctx.staff[1]?.id ?? null,
      declaration_type: "conflicts_of_interest",
      description: "Annual declaration — no conflicts.",
      status: lit(ctx, "ethics_declarations", "status") ?? "submitted",
    }, S);
  }
  await ins(db, ctx, "gov_board_reports", {
    title: "Q1 board report",
    period_start: "2026-07-01",
    period_end: "2026-09-30",
    content_ref: "demo/gov/q1-board-report.pdf",
    status: lit(ctx, "gov_board_reports", "status") ?? "published",
  }, S);
  if (role) {
    await ins(db, ctx, "gov_decision_rights", {
      decision_type: "expenditure",
      role_id: idOf(role),
      approval_level: 2,
      limit_amount: 10000,
    }, S);
    await ins(db, ctx, "gov_raci_assignments", {
      subject: "Matchday operations",
      role_id: idOf(role),
      raci_type: "accountable",
    }, S, 1);
  }
  await ins(db, ctx, "gov_delegations", {
    delegator_id: ctx.staff[0]?.id ?? null,
    delegate_id: ctx.staff[1]?.id ?? null,
    scope: "team_sheet_approval",
    starts_on: "2026-09-01",
    ends_on: "2026-12-31",
    status: lit(ctx, "gov_delegations", "status") ?? "active",
  }, S);
  await ins(db, ctx, "gov_governance_calendar", {
    title: "AGM — January 2027",
    due_on: "2027-01-31",
    owner_id: ctx.staff[0]?.id ?? null,
    status: lit(ctx, "gov_governance_calendar", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "gov_org_changes", {
    change_type: "restructure",
    description: "Academy restructure proposal.",
    effective_on: "2027-01-01",
  }, S);

  // Ethics & safeguarding.
  const ethPol = await ins(db, ctx, "ethics_policies", {
    title: "Gifts & Hospitality Policy",
    policy_type: "conduct",
    version: "1.0",
    effective_from: "2026-07-01",
    status: lit(ctx, "ethics_policies", "status") ?? "active",
  }, S);
  void ethPol;
  const course = await ins(db, ctx, "ethics_training_courses", {
    title: "Safeguarding essentials",
    audience: "all_staff",
    due_on: "2026-10-31",
    status: lit(ctx, "ethics_training_courses", "status") ?? "active",
  }, S);
  if (course) {
    await ins(db, ctx, "ethics_training_completions", {
      course_id: idOf(course),
      person_id: ctx.staff[5]?.id ?? null,
      completed_on: "2026-09-10",
    }, S);
    await ins(db, ctx, "ethics_training_completions", {
      course_id: idOf(course),
      person_id: ctx.staff[6]?.id ?? null,
      completed_on: null,
    }, S, 1);
  }
  await ins(db, ctx, "ethics_gifts_hospitality", {
    giver: "Demo Sponsor",
    recipient_id: ctx.staff[12]?.id ?? null,
    value_estimate: 150,
    description: "Hospitality tickets — sponsor event",
    status: lit(ctx, "ethics_gifts_hospitality", "status", [/declared|approved/i]) ?? "declared",
  }, S);
  await ins(db, ctx, "ethics_integrity_reports", {
    title: "Quarterly integrity report",
    integrity_type: "quarterly",
    summary: "No issues reported this quarter.",
    reported_on: "2026-09-30",
    status: lit(ctx, "ethics_integrity_reports", "status") ?? "submitted",
  }, S);
  const inv = await ins(db, ctx, "ethics_investigations", {
    title: "Expense claim investigation",
    case_ref: "ETH-2026-001",
    lead_id: ctx.staff[0]?.id ?? null,
    status: lit(ctx, "ethics_investigations", "status", [/open|in_progress/i]) ?? "open",
  }, S);
  if (inv) {
    await ins(db, ctx, "ethics_whistleblowing_reports", {
      category: "expenses",
      summary: "Anonymous report regarding expense claims.",
      received_at: "2026-09-14T09:00:00Z",
      status: lit(ctx, "ethics_whistleblowing_reports", "status") ?? "under_review",
    }, S);
  }
  const safe = await ins(db, ctx, "safeguarding_cases", {
    case_reference: "SAFE-2026-001",
    player_id: ctx.academyPlayers[1]?.id ?? null,
    reporter_id: ctx.staff[14]?.id ?? null,
    category: "welfare_concern",
    severity: "medium",
    status: lit(ctx, "safeguarding_cases", "status", [/open|under_review/i]) ?? "open",
    summary: "Demo safeguarding concern — U16 player.",
  }, S);
  if (safe) {
    await ins(db, ctx, "safeguarding_actions", {
      case_id: idOf(safe),
      action: "Initial assessment completed",
      notes: "Assessment notes recorded.",
      actor_id: ctx.staff[5]?.id ?? null,
    }, S);
    await ins(db, ctx, "safeguarding_reviews", {
      case_id: idOf(safe),
      outcome: "monitor",
      notes: "Continue monitoring; review in 30 days.",
      reviewer_id: ctx.staff[0]?.id ?? null,
      review_date: "2026-10-20",
    }, S);
  }
  await ins(db, ctx, "ethics_safeguarding_cases", {
    case_ref: "ETH-SAFE-001",
    summary: "Ethics-side safeguarding case.",
    reported_on: "2026-09-16",
    status: lit(ctx, "ethics_safeguarding_cases", "status") ?? "open",
  }, S);

  // Security & risk.
  await ins(db, ctx, "sec_risks", {
    title: "Matchday crowd risk — Demo Stadium",
    owner_id: ctx.staff[13]?.id ?? null,
    likelihood: "medium",
    impact: "high",
    mitigation: "Increased stewarding + search procedures.",
    status: lit(ctx, "sec_risks", "status", [/open|mitigating/i]) ?? "open",
  }, S);
  await ins(db, ctx, "sec_procedures", {
    title: "Evacuation procedure — stadium",
    procedure_type: "evacuation",
    document_key: "sec/evacuation-stadium.pdf",
    review_on: "2027-01-31",
    status: lit(ctx, "sec_procedures", "status") ?? "active",
  }, S);
  await ins(db, ctx, "sec_incidents", {
    title: "Perimeter breach — Gate 4",
    severity: "low",
    location: "Demo Stadium",
    occurred_at: "2026-09-13T14:30:00Z",
    status: lit(ctx, "sec_incidents", "status") ?? "reported",
  }, S);
  await ins(db, ctx, "sec_inspections", {
    title: "CCTV inspection — September",
    facility_id: ctx.stadiumFacilityId || null,
    due_on: "2026-10-01",
    findings: "All cameras operational.",
    status: lit(ctx, "sec_inspections", "status") ?? "completed",
  }, S);
  await ins(db, ctx, "sec_access_passes", {
    title: "Media pass — MW6",
    holder_id: ctx.staff[11]?.id ?? null,
    area: "media_zone",
    valid_from_at: "2026-09-26T15:00:00Z",
    valid_to_at: "2026-09-26T21:00:00Z",
    status: lit(ctx, "sec_access_passes", "status", [/issued|active/i]) ?? "issued",
  }, S);
  await ins(db, ctx, "sec_visitors", {
    title: "Sponsor guest visit",
    host_id: ctx.staff[12]?.id ?? null,
    visit_at: "2026-09-26T18:00:00Z",
    status: lit(ctx, "sec_visitors", "status", [/expected|pre_registered/i]) ?? "expected",
  }, S);
  const nextFix = ctx.fixtures.find((f) => f.status === "scheduled");
  await ins(db, ctx, "sec_security_plans", {
    title: "Matchday security plan — MW6",
    fixture_id: nextFix?.id ?? null,
    plan_type: "matchday",
    document_key: "sec/matchday-mw6.pdf",
    status: lit(ctx, "sec_security_plans", "status") ?? "draft",
  }, S);

  // SOPs.
  const sopDoc = await ins(db, ctx, "sop_documents", {
    title: "Matchday Operations SOP",
    doc_type: "procedure",
    owner_id: ctx.staff[13]?.id ?? null,
    summary: "Standard matchday operating procedure.",
    status: lit(ctx, "sop_documents", "status") ?? "published",
  }, S);
  if (sopDoc) {
    await ins(db, ctx, "sop_document_versions", {
      document_id: idOf(sopDoc),
      version_label: "1.0",
      content_ref: "sop/matchday-ops-v1.pdf",
      change_note: "Initial publication",
    }, S);
    await ins(db, ctx, "sop_acknowledgements", {
      document_id: idOf(sopDoc),
      person_id: ctx.staff[0]?.id ?? null,
      acknowledged_at: "2026-09-01T09:00:00Z",
    }, S);
  }
  const proc = await ins(db, ctx, "sop_procedures", {
    title: "Injury escalation procedure",
    category: "medical",
    owner_id: ctx.staff[5]?.id ?? null,
    content_ref: "sop/injury-escalation.pdf",
    status: lit(ctx, "sop_procedures", "status") ?? "active",
  }, S);
  if (proc) {
    await ins(db, ctx, "sop_checklists", {
      title: "Matchday medical checklist",
      context: "matchday",
      items: JSON.stringify(["physio present", "treatment room stocked", "ambulance contact confirmed"]),
      status: lit(ctx, "sop_checklists", "status", [/active|draft/i]) ?? "active",
    }, S);
  }
  await ins(db, ctx, "sop_templates", {
    title: "Incident report template",
    template_type: "incident",
    content_ref: "sop/templates/incident-report.docx",
    status: lit(ctx, "sop_templates", "status") ?? "active",
  }, S);
}

// ---------------------------------------------------------------------------
// 13. Media, marketing, communications, events
// ---------------------------------------------------------------------------

async function seedMedia(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "media";
  const nextFix = ctx.fixtures.find((f) => f.status === "scheduled");
  const captain = ctx.players[0];

  await ins(db, ctx, "media_press_conferences", {
    title: "Pre-match press conference — MW6",
    fixture_id: nextFix?.id ?? null,
    starts_at: "2026-09-26T16:30:00Z",
    spokesperson_id: ctx.staff[0]?.id ?? null,
    status: lit(ctx, "media_press_conferences", "status", [/scheduled/i]) ?? "scheduled",
  }, S);
  await ins(db, ctx, "media_statements", {
    title: "Club statement — injury update",
    body: "The club can confirm Tiago Mendes is undergoing rehabilitation.",
    spokesperson_id: ctx.staff[11]?.id ?? null,
    status: lit(ctx, "media_statements", "status") ?? "published",
  }, S);
  await ins(db, ctx, "media_accreditations", {
    title: "Press accreditation — MW6",
    outlet: "Demo Sports Daily",
    fixture_id: nextFix?.id ?? null,
    applicant: "Demo Journalist",
    status: lit(ctx, "media_accreditations", "status") ?? "approved",
  }, S);
  await ins(db, ctx, "media_media_requests", {
    title: "Interview request — captain",
    outlet: "Demo Radio",
    requested_by: "Demo Journalist",
    due_at: "2026-09-25T12:00:00Z",
    status: lit(ctx, "media_media_requests", "status", [/pending|received/i]) ?? "pending",
  }, S);

  await ins(db, ctx, "mktg_campaigns", {
    title: "2026/27 Season Ticket Campaign",
    starts_on: "2026-07-01",
    ends_on: "2027-05-31",
    status: lit(ctx, "mktg_campaigns", "status", [/active|running/i]) ?? "active",
  }, S);
  await ins(db, ctx, "mktg_content_items", {
    title: "Match preview content — MW6",
    content_type: "match_preview",
    fixture_id: nextFix?.id ?? null,
    body: "Preview content for upcoming fixture.",
    publish_at: "2026-09-26T10:00:00Z",
    status: lit(ctx, "mktg_content_items", "status") ?? "draft",
  }, S);
  const cal = await ins(db, ctx, "mktg_calendar_entries", {
    title: "Content calendar — September",
    starts_at: "2026-09-01T00:00:00Z",
    status: lit(ctx, "mktg_calendar_entries", "status") ?? "active",
  }, S);
  void cal;
  await ins(db, ctx, "mktg_interviews", {
    title: "Player interview — Tiago Mendes (injury update)",
    player_id: byRole(ctx, "injured_rehab")?.id ?? null,
    outlet: "Demo TV",
    starts_at: "2026-09-24T11:00:00Z",
    status: lit(ctx, "mktg_interviews", "status", [/scheduled/i]) ?? "scheduled",
  }, S);
  await ins(db, ctx, "mktg_approvals", {
    title: "Approve matchday social posts",
    approver_id: ctx.staff[11]?.id ?? null,
    status: lit(ctx, "mktg_approvals", "status", [/pending|submitted/i]) ?? "pending",
  }, S);
  await ins(db, ctx, "mktg_crisis_cases", {
    title: "Social media mention — false injury rumor",
    severity: "medium",
    plan: "Prepared holding statement.",
    owner_id: ctx.staff[11]?.id ?? null,
    status: lit(ctx, "mktg_crisis_cases", "status", [/monitoring|open/i]) ?? "monitoring",
  }, S);
  await ins(db, ctx, "mktg_performance_reports", {
    title: "August social performance report",
    period: "2026-08",
    status: lit(ctx, "mktg_performance_reports", "status") ?? "published",
  }, S);
  await ins(db, ctx, "mktg_production_requests", {
    title: "Matchday video highlights package",
    request_type: "video",
    due_on: "2026-09-27",
    status: lit(ctx, "mktg_production_requests", "status", [/in_progress|approved/i]) ?? "approved",
  }, S);

  // Player PR — player_id* throughout.
  if (captain) {
    const bp = await ins(db, ctx, "ppr_brand_profiles", {
      player_id: captain.id,
      positioning: "Professional, community-focused",
      strategy_ref: "demo/ppr/brand-strategy.pdf",
      status: lit(ctx, "ppr_brand_profiles", "status") ?? "active",
    }, S);
    void bp;
    await ins(db, ctx, "ppr_brand_partnerships", {
      player_id: captain.id,
      partner: "DemoKit Sports",
      starts_on: "2026-07-01",
      ends_on: "2027-06-30",
      status: lit(ctx, "ppr_brand_partnerships", "status") ?? "active",
    }, S);
    await ins(db, ctx, "ppr_sponsor_obligations", {
      player_id: captain.id,
      sponsor: "DemoKit Sports",
      obligation_type: "appearance",
      due_on: "2026-10-15",
      status: lit(ctx, "ppr_sponsor_obligations", "status") ?? "fulfilled",
    }, S);
    const appearance = await ins(db, ctx, "ppr_media_appearances", {
      player_id: captain.id,
      title: "Club podcast appearance",
      starts_at: "2026-09-19T17:00:00Z",
      status: lit(ctx, "ppr_media_appearances", "status") ?? "completed",
    }, S);
    if (appearance) {
      await ins(db, ctx, "ppr_briefings", {
        appearance_id: idOf(appearance),
        content_ref: "demo/ppr/briefing-podcast.pdf",
      }, S);
    }
    await ins(db, ctx, "ppr_image_rights_consents", {
      player_id: captain.id,
      scope: "club_photography",
      expires_on: "2028-06-30",
      status: lit(ctx, "ppr_image_rights_consents", "status") ?? "granted",
    }, S);
    await ins(db, ctx, "ppr_media_training", {
      player_id: captain.id,
      session_on: "2026-09-16",
      trainer: "Demo Media Trainer",
    }, S);
    await ins(db, ctx, "ppr_content_calendar", {
      title: "Captain content — matchweek",
      platform: "instagram",
      scheduled_at: "2026-09-26T12:00:00Z",
      player_id: captain.id,
      status: lit(ctx, "ppr_content_calendar", "status") ?? "scheduled",
    }, S);
    await ins(db, ctx, "ppr_media_requests", {
      outlet: "Demo Magazine",
      request_type: "photoshoot",
      requested_for: "2026-10-10T10:00:00Z",
      player_id: captain.id,
      status: lit(ctx, "ppr_media_requests", "status", [/pending|received/i]) ?? "pending",
    }, S);
  }
  await ins(db, ctx, "ppr_statements", {
    title: "Statement — contract renewal talks",
    status: lit(ctx, "ppr_statements", "status") ?? "draft",
  }, S);
  await ins(db, ctx, "ppr_reputation_incidents", {
    title: "False transfer rumor",
    severity: "low",
    reported_at: "2026-09-17T10:00:00Z",
    status: lit(ctx, "ppr_reputation_incidents", "status", [/resolved|closed/i]) ?? "resolved",
  }, S);
  await ins(db, ctx, "ppr_asset_library", {
    asset_type: "photo",
    file_ref: "demo/ppr/squad-photo-2026.jpg",
    consent_ref: "consent-captain",
    status: lit(ctx, "ppr_asset_library", "status") ?? "approved",
  }, S);

  // Internal comms.
  await ins(db, ctx, "comms_announcements", {
    title: "Matchweek 6 — squad list Friday 17:00",
    body: "Matchday squad list will be published Friday 17:00.",
    audience: "first_team",
    published_at: "2026-09-22T09:00:00Z",
    status: lit(ctx, "comms_announcements", "status") ?? "published",
  }, S);
  const thread = await ins(db, ctx, "comms_message_threads", {
    title: "MW6 logistics thread",
    status: lit(ctx, "comms_message_threads", "status") ?? "open",
  }, S);
  const meeting = await ins(db, ctx, "comms_meetings", {
    title: "Weekly football ops meeting",
    starts_at: "2026-09-23T09:00:00Z",
    ends_at: "2026-09-23T10:00:00Z",
    location: "Demo Club Offices",
    status: lit(ctx, "comms_meetings", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "comms_action_items", {
    title: "Confirm hotel manifests",
    meeting_id: idOf(meeting) || null,
    owner_id: ctx.staff[9]?.id ?? null,
    due_on: "2026-09-24",
    status: lit(ctx, "comms_action_items", "status", [/open|pending/i]) ?? "open",
  }, S);
  await ins(db, ctx, "comms_acknowledgements", {
    title: "Acknowledged — travel policy update",
    user_id: ctx.staff[0]?.id ?? null,
    acknowledged_at: "2026-09-15T10:00:00Z",
    status: lit(ctx, "comms_acknowledgements", "status") ?? "acknowledged",
  }, S);
  await ins(db, ctx, "comms_escalations", {
    title: "Kit shortage report",
    raised_by_id: ctx.staff[10]?.id ?? null,
    owner_id: ctx.staff[13]?.id ?? null,
    severity: "medium",
    status: lit(ctx, "comms_escalations", "status", [/open/i]) ?? "open",
  }, S);
  await ins(db, ctx, "comms_shared_documents", {
    title: "Season playing philosophy",
    storage_key: "comms/philosophy-2026.pdf",
    audience: "all_staff",
    status: lit(ctx, "comms_shared_documents", "status") ?? "published",
  }, S);
  void thread;

  // Club events & hospitality.
  const ev = await ins(db, ctx, "cevent_events", {
    title: "Matchday Hospitality Evening — MW6",
    event_type: "hospitality",
    starts_at: "2026-09-26T18:00:00Z",
    venue: "Demo Stadium — hospitality lounge",
    description: "Sponsor & guest evening before kickoff.",
    status: lit(ctx, "cevent_events", "status", [/planned|scheduled/i]) ?? "scheduled",
  }, S);
  if (ev) {
    const eid = idOf(ev);
    await ins(db, ctx, "cevent_registrations", {
      event_id: eid,
      attendee_name: "Demo Sponsor Guest 1",
      attendee_type: "sponsor",
      status: lit(ctx, "cevent_registrations", "status") ?? "registered",
    }, S);
    await ins(db, ctx, "cevent_guests", {
      event_id: eid,
      guest_name: "Demo VIP Guest",
      organisation: "Demo Sponsor",
      invited_by: ctx.staff[12]?.id ?? null,
      status: lit(ctx, "cevent_guests", "status") ?? "confirmed",
    }, S, 1);
    await ins(db, ctx, "cevent_hospitality_packages", {
      name: "Matchday VIP package",
      description: "Dinner + match seats + meet & greet.",
      capacity: 40,
      price: 350,
      status: lit(ctx, "cevent_hospitality_packages", "status") ?? "active",
    }, S);
    const partner = await ins(db, ctx, "cevent_partners", {
      name: "Demo Hospitality Partner",
      partner_type: "catering",
      contact_name: "Demo Contact",
      contact_email: "events@demohospitality.example.invalid",
      status: lit(ctx, "cevent_partners", "status") ?? "active",
    }, S);
    if (partner) {
      await ins(db, ctx, "cevent_expenditure", {
        event_id: eid,
        description: "Catering & entertainment",
        amount: 4500,
        currency: "EUR",
      }, S);
    }
    if (captain) {
      await ins(db, ctx, "cevent_appearances", {
        event_id: eid,
        player_id: captain.id,
        commitment_type: "appearance",
        starts_at: "2026-09-26T18:30:00Z",
        status: lit(ctx, "cevent_appearances", "status") ?? "confirmed",
      }, S);
    }
    await ins(db, ctx, "cevent_event_reports", {
      event_id: eid,
      title: "Post-event report",
      summary: "Attendance 92%; sponsor feedback positive.",
      status: lit(ctx, "cevent_event_reports", "status") ?? "draft",
    }, S);
  }

  // Team culture.
  const cult = await ins(db, ctx, "culture_events", {
    title: "Team bonding dinner — September",
    event_type: "team_dinner",
    starts_at: "2026-09-19T19:00:00Z",
    venue: "Demo Restaurant",
    status: lit(ctx, "culture_events", "status") ?? "scheduled",
  }, S);
  if (cult) {
    const cid = idOf(cult);
    await ins(db, ctx, "culture_dinner_plans", {
      event_id: cid,
      restaurant: "Demo Restaurant",
      reservation_ref: "RES-7788",
      seating: { layout: "banquet" },
      menu: { starter: "soup", main: "grilled chicken", dessert: "cheesecake" },
      status: lit(ctx, "culture_dinner_plans", "status") ?? "planned",
    }, S);
    for (let i = 0; i < 3; i++) {
      const p = ctx.players[i];
      if (p) {
        await ins(db, ctx, "culture_rsvps", {
          event_id: cid,
          person_id: p.id,
          status: lit(ctx, "culture_rsvps", "status") ?? "attending",
        }, S, i);
      }
    }
    await ins(db, ctx, "culture_transport", {
      event_id: cid,
      transport_ref: "BUS-01",
      pickup_at: "2026-09-19T18:30:00Z",
    }, S);
    await ins(db, ctx, "culture_social_budgets", {
      season: "2026/27",
      amount: 8000,
      currency: "EUR",
    }, S);
    await ins(db, ctx, "culture_feedback", {
      event_id: cid,
      rating: 5,
      comments: "Great evening; team bonding improved.",
    }, S);
  }
  await ins(db, ctx, "culture_birthdays", {
    person_name: ctx.players[5]?.name ?? "Player",
    birthday: "1998-11-03",
    person_id: ctx.players[5]?.id ?? null,
  }, S);
  await ins(db, ctx, "culture_celebrations", {
    title: "Win celebration — MW4 victory",
    celebration_type: "win",
    occurs_on: "2026-09-14",
    status: lit(ctx, "culture_celebrations", "status") ?? "completed",
  }, S);
  await ins(db, ctx, "culture_recognitions", {
    person_id: ctx.players[9]?.id ?? null,
    title: "Player of the month — August",
    awarded_on: "2026-09-01",
  }, S);
  await ins(db, ctx, "culture_traditions", {
    title: "First-team anthem tradition",
    description: "Squad gathers to sing club anthem before big matches.",
  }, S);
  await ins(db, ctx, "culture_dietary_requirements", {
    person_id: ctx.players[2]?.id ?? null,
    requirement: "gluten_free",
  }, S);
}

// ---------------------------------------------------------------------------
// 14. Performance, welfare, relations, nutrition, kit
// ---------------------------------------------------------------------------

async function seedPerformance(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "performance";
  const nextFix = ctx.fixtures.find((f) => f.status === "scheduled");

  await ins(db, ctx, "perf_programmes", {
    player_id: ctx.players[0]?.id ?? null,
    title: "2026/27 Performance Programme",
    start_on: "2026-07-01",
    status: lit(ctx, "perf_programmes", "status") ?? "active",
  }, S);
  await ins(db, ctx, "perf_objectives", {
    player_id: ctx.players[0]?.id ?? null,
    title: "Increase high-speed running 10%",
    review_on: "2026-12-31",
    status: lit(ctx, "perf_objectives", "status") ?? "active",
  }, S);
  const fitnessTest = await ins(db, ctx, "perf_fitness_tests", {
    test_name: "Yo-Yo intermittent recovery test — squad",
    scheduled_on: "2026-09-10",
    status: lit(ctx, "perf_fitness_tests", "status", [/completed|scheduled/i]) ?? "completed",
  }, S);
  if (fitnessTest) {
    await ins(db, ctx, "perf_fitness_results", {
      test_id: idOf(fitnessTest),
      player_id: ctx.players[0]?.id,
      result_value: 18.5,
    }, S);
  }
  await ins(db, ctx, "perf_gps_imports", {
    source: "demo-gps",
    session_ref: "MW4-match",
    imported_at: "2026-09-15T20:00:00Z",
    status: lit(ctx, "perf_gps_imports", "status") ?? "processed",
    rows_total: 25,
    rows_imported: 25,
    rows_skipped: 0,
  }, S);
  // Per-player match summaries for played fixtures.
  for (let i = 0; i < 4; i++) {
    const f = ctx.fixtures[i]!;
    for (let j = 0; j < 5; j++) {
      const p = ctx.players[j];
      if (p) {
        await ins(db, ctx, "perf_match_summaries", {
          fixture_id: f.id,
          player_id: p.id,
          summary_ref: `demo/perf/${f.id}/${p.id}.json`,
        }, S, j);
      }
    }
  }
  await ins(db, ctx, "perf_metric_observations", {
    player_id: ctx.players[0]?.id,
    metric_key: "sprint_distance",
    metric_value: 1120,
    metric_unit: "m",
    session_date: "2026-09-13",
    source: "gps",
  }, S);
  await ins(db, ctx, "perf_training_loads", {
    player_id: ctx.players[1]?.id,
    load_date: "2026-09-15",
    load_value: 620,
    load_unit: "AU",
    source_ref: "session-MW5-D3",
  }, S);
  await ins(db, ctx, "perf_workload_alerts", {
    player_id: ctx.players[1]?.id,
    alert_type: "high_load",
    raised_at: "2026-09-16T08:00:00Z",
    status: lit(ctx, "perf_workload_alerts", "status", [/acknowledged|open/i]) ?? "acknowledged",
  }, S);
  await ins(db, ctx, "perf_recovery_activities", {
    player_id: ctx.players[1]?.id,
    activity: "contrast_water_therapy",
    scheduled_at: "2026-09-17T15:00:00Z",
    status: lit(ctx, "perf_recovery_activities", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "perf_review_meetings", {
    player_id: ctx.players[0]?.id ?? null,
    meeting_on: "2026-09-24",
    summary: "Weekly performance review — captain.",
    status: lit(ctx, "perf_review_meetings", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "perf_athlete_mappings", {
    external_athlete_id: "demo-athlete-001",
    player_id: ctx.players[0]?.id,
    source: "demo-gps",
  }, S);

  // Welfare — all player_id*.
  for (let i = 0; i < Math.min(ctx.players.length, 6); i++) {
    await ins(db, ctx, "welf_profiles", {
      player_id: ctx.players[i]!.id,
      support_summary: "Standard welfare profile.",
      status: lit(ctx, "welf_profiles", "status") ?? "active",
    }, S, i);
  }
  await ins(db, ctx, "welf_check_ins", {
    player_id: byRole(ctx, "injured_rehab")?.id,
    scheduled_at: "2026-09-17T10:00:00Z",
    status: lit(ctx, "welf_check_ins", "status") ?? "completed",
  }, S);
  await ins(db, ctx, "welf_support_requests", {
    player_id: byRole(ctx, "new_signing")?.id,
    request_type: "relocation_assistance",
    status: lit(ctx, "welf_support_requests", "status", [/open|submitted/i]) ?? "open",
  }, S);
  await ins(db, ctx, "welf_counselling_appointments", {
    player_id: byRole(ctx, "injured_clearance")?.id,
    scheduled_at: "2026-09-22T14:00:00Z",
    provider_ref: "demo/sports-psychologist",
    status: lit(ctx, "welf_counselling_appointments", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "welf_family_support", {
    player_id: ctx.players[0]?.id,
    support_type: "matchday_family_liaison",
    status: lit(ctx, "welf_family_support", "status") ?? "active",
  }, S);
  await ins(db, ctx, "welf_workload_concerns", {
    player_id: byRole(ctx, "injured_rehab")?.id,
    summary: "Workload concern — rehab + first team exposure",
    status: lit(ctx, "welf_workload_concerns", "status", [/open/i]) ?? "open",
  }, S);
  await ins(db, ctx, "welf_grievances", {
    player_id: byRole(ctx, "registration_pending")?.id,
    summary: "Demo welfare grievance — registration delays",
    status: lit(ctx, "welf_grievances", "status", [/open/i]) ?? "open",
  }, S);
  await ins(db, ctx, "welf_financial_education", {
    title: "Financial planning workshop — first team",
    session_on: "2026-10-08",
  }, S);
  await ins(db, ctx, "welf_language_support", {
    player_id: ctx.players[8]?.id,
    language: "portuguese",
    provider: "Demo Language School",
    status: lit(ctx, "welf_language_support", "status") ?? "active",
  }, S);
  await ins(db, ctx, "welf_relocation_assistance", {
    player_id: byRole(ctx, "new_signing")?.id,
    arrival_on: "2026-09-01",
    status: lit(ctx, "welf_relocation_assistance", "status", [/in_progress|approved/i]) ?? "in_progress",
  }, S);
  await ins(db, ctx, "welf_career_development", {
    player_id: ctx.players[0]?.id,
    plan_ref: "demo/welf/career-plan-captain.pdf",
    status: lit(ctx, "welf_career_development", "status") ?? "active",
  }, S);
  await ins(db, ctx, "welf_retirement_transition", {
    player_id: ctx.players[22]?.id,
    plan_ref: "demo/welf/veteran-transition.pdf",
    status: lit(ctx, "welf_retirement_transition", "status", [/planned/i]) ?? "planned",
  }, S);

  // Player relations — player_id* / mentor/mentee.
  const survey = await ins(db, ctx, "rel_surveys", {
    title: "Season climate survey",
    opens_on: "2026-09-01",
    closes_on: "2026-10-15",
    status: lit(ctx, "rel_surveys", "status", [/open|active/i]) ?? "open",
  }, S);
  if (survey) {
    await ins(db, ctx, "rel_survey_responses", {
      survey_id: idOf(survey),
      responses: { overall: 4, comments: "Good season so far." },
    }, S);
  }
  await ins(db, ctx, "rel_feedback_sessions", {
    player_id: ctx.players[0]?.id,
    held_on: "2026-09-18",
    summary_ref: "demo/rel/captain-roundtable.pdf",
    status: lit(ctx, "rel_feedback_sessions", "status") ?? "completed",
  }, S);
  await ins(db, ctx, "rel_meetings", {
    player_id: ctx.players[0]?.id,
    meeting_type: "player_committee",
    scheduled_at: "2026-09-24T17:00:00Z",
    status: lit(ctx, "rel_meetings", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "rel_mentoring", {
    mentor_id: ctx.players[0]?.id,
    mentee_id: ctx.academyPlayers[0]?.id ?? null,
    starts_on: "2026-09-01",
    status: lit(ctx, "rel_mentoring", "status") ?? "active",
  }, S);
  await ins(db, ctx, "rel_recognitions", {
    player_id: ctx.players[9]?.id,
    title: "Community contribution award",
    awarded_on: "2026-09-05",
  }, S);
  await ins(db, ctx, "rel_grievances", {
    player_id: byRole(ctx, "contract_expiring")?.id,
    summary: "Demo relations grievance — contract communication",
    status: lit(ctx, "rel_grievances", "status", [/open/i]) ?? "open",
  }, S);
  await ins(db, ctx, "rel_concerns_requests", {
    player_id: byRole(ctx, "suspended")?.id,
    summary: "Concern — selection communication during suspension",
    status: lit(ctx, "rel_concerns_requests", "status", [/open/i]) ?? "open",
  }, S);
  await ins(db, ctx, "rel_development_objectives", {
    player_id: ctx.players[0]?.id,
    objective: "Leadership development — captaincy",
    review_on: "2026-12-01",
    status: lit(ctx, "rel_development_objectives", "status") ?? "active",
  }, S);
  await ins(db, ctx, "rel_exit_interviews", {
    player_id: ctx.players[23]?.id,
    conducted_on: "2026-09-10",
    summary_ref: "demo/rel/exit-interview.pdf",
    status: lit(ctx, "rel_exit_interviews", "status") ?? "completed",
  }, S);
  await ins(db, ctx, "rel_agent_communications", {
    player_id: ctx.players[0]?.id,
    agent_ref: "Demo Sports Group",
    summary: "Contract discussion update — captain.",
    occurred_on: "2026-09-18",
  }, S);
  await ins(db, ctx, "rel_leadership_group", {
    player_id: ctx.players[0]?.id,
    leadership_role: "captain",
    from_on: "2026-07-01",
    status: lit(ctx, "rel_leadership_group", "status") ?? "active",
  }, S);

  // Nutrition.
  await ins(db, ctx, "nutr_menus", {
    name: "Matchday nutrition menu — MW6",
    meal_type: "matchday",
    items: JSON.stringify(["pre-match carb meal", "halftime fruit", "recovery shake"]),
    status: lit(ctx, "nutr_menus", "status", [/approved|draft/i]) ?? "approved",
  }, S);
  const mealPlan = await ins(db, ctx, "nutr_meal_plans", {
    title: "Individual meal plan — captain",
    plan_date: "2026-09-26",
    meal_type: "matchday",
    audience: "player",
    status: lit(ctx, "nutr_meal_plans", "status") ?? "active",
  }, S);
  await ins(db, ctx, "nutr_dietary_requirements", {
    person_id: ctx.players[2]?.id,
    requirement_type: "vegetarian",
    notes: "No meat products.",
  }, S);
  if (nextFix) {
    await ins(db, ctx, "nutr_matchday_catering", {
      fixture_id: nextFix.id,
      meal_type: "pre_match",
      serving_time: "17:00",
      status: lit(ctx, "nutr_matchday_catering", "status", [/confirmed|ordered/i]) ?? "confirmed",
    }, S);
  }
  await ins(db, ctx, "nutr_catering_orders", {
    event_ref: "MW6-matchday",
    order_date: "2026-09-20",
    status: lit(ctx, "nutr_catering_orders", "status") ?? "delivered",
  }, S);
  await ins(db, ctx, "nutr_stock_items", {
    name: "Protein supplements",
    quantity: 40,
    unit: "units",
  }, S);
  await ins(db, ctx, "nutr_supplement_approvals", {
    player_id: ctx.players[6]?.id,
    product: "Creatine monohydrate",
    reason: "Sports science recommendation.",
    status: lit(ctx, "nutr_supplement_approvals", "status", [/approved/i]) ?? "approved",
  }, S);
  if (mealPlan) {
    await ins(db, ctx, "nutr_feedback", {
      meal_plan_id: idOf(mealPlan),
      rating: 4,
      comments: "Good portions; timing works.",
    }, S);
  }

  // Kit & equipment.
  const kitItem = await ins(db, ctx, "kit_items", {
    name: "Home kit 2026/27",
    category: "shirt",
    sku: "KIT-HOME-26",
    size: "M",
    status: lit(ctx, "kit_items", "status") ?? "active",
  }, S);
  const bibs = await ins(db, ctx, "kit_items", {
    name: "Training bibs",
    category: "bib",
    sku: "KIT-BIB-01",
    status: lit(ctx, "kit_items", "status") ?? "active",
  }, S, 1);
  for (let i = 0; i < 2; i++) {
    const item = i === 0 ? kitItem : bibs;
    if (item) {
      await ins(db, ctx, "kit_stock_levels", {
        item_id: idOf(item),
        location: "Demo Performance Centre",
        quantity: i === 0 ? 45 : 60,
      }, S, i);
      await ins(db, ctx, "kit_issues", {
        item_id: idOf(item),
        issued_to_id: ctx.players[i]?.id ?? null,
        issued_on: "2026-09-01",
        status: lit(ctx, "kit_issues", "status") ?? "issued",
      }, S, i);
    }
  }
  await ins(db, ctx, "kit_orders", {
    supplier: "DemoKit Sports",
    description: "Training wear restock",
    ordered_on: "2026-09-10",
    status: lit(ctx, "kit_orders", "status", [/delivered|received/i]) ?? "delivered",
  }, S);
  await ins(db, ctx, "kit_repairs", {
    item_id: kitItem ? idOf(kitItem) : null,
    issue: "Goalkeeper gloves — palm wear",
    status: lit(ctx, "kit_repairs", "status", [/in_progress|open/i]) ?? "in_progress",
  }, S);
  await ins(db, ctx, "kit_laundry_batches", {
    label: "Matchday laundry — MW5",
    received_on: "2026-09-14",
    status: lit(ctx, "kit_laundry_batches", "status") ?? "completed",
  }, S);
  if (nextFix) {
    await ins(db, ctx, "kit_matchday_kit_plans", {
      fixture_id: nextFix.id,
      kit_type: "home",
      notes: "Home kit for MW6.",
      status: lit(ctx, "kit_matchday_kit_plans", "status") ?? "confirmed",
    }, S);
    await ins(db, ctx, "kit_readiness_checklists", {
      fixture_id: nextFix.id,
      title: "Kit readiness checklist — MW6",
      items: JSON.stringify(["kits packed", "boots checked", "medical kit stocked"]),
      status: lit(ctx, "kit_readiness_checklists", "status", [/in_progress|pending/i]) ?? "in_progress",
    }, S);
  }

  // Player availability (player_id -> academy_players) + misc docs.
  await ins(db, ctx, "player_availability", {
    player_id: ctx.academyPlayers[0]?.id,
    availability_status: "available",
    source: "demo-seed",
    effective_from: "2026-09-01",
    notes: "Fully fit.",
  }, S);
  const docRow = await ins(db, ctx, "documents", {
    owner_type: "player",
    owner_id: ctx.players[0]?.id ?? ctx.clubId,
    document_type: "squad_list",
    file_name: "matchweek-6-squad-list.pdf",
    mime_type: "application/pdf",
    size_bytes: 102400,
    storage_key: "demo/documents/mw6-squad-list.pdf",
    status: lit(ctx, "documents", "status", [/verified|uploaded/i]) ?? "uploaded",
    uploaded_by: ctx.staff[9]?.id ?? null,
  }, S);
  if (docRow) {
    await ins(db, ctx, "document_verifications", {
      document_id: idOf(docRow),
      decision: "verified",
      notes: "Verified against registration records.",
      actor_id: ctx.staff[0]?.id ?? null,
    }, S);
  }
  // event_participants.event_id -> academy_events.
  const acadEvent = await db.query<{ id: string }>(
    `SELECT id::text AS id FROM academy_events
      WHERE club_id=$1 ORDER BY created_at DESC LIMIT 1`,
    [ctx.clubId],
  );
  const aeId = acadEvent.rows[0]?.id;
  if (aeId) {
    await ins(db, ctx, "event_participants", {
      event_id: aeId,
      participant_type: "player",
      participant_id: ctx.academyPlayers[0]?.id ?? null,
      rsvp_status: "confirmed",
      display_name: ctx.academyPlayers[0]?.name ?? "Player",
    }, S);
  }
}

// ---------------------------------------------------------------------------
// 15. AI, automation, shared ops, command centre, dependencies
// ---------------------------------------------------------------------------

async function seedIntelligence(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "intelligence";

  const agent = await ins(db, ctx, "aiops_agents", {
    title: "Matchday Analyst Agent",
    agent_type: "analyst",
    purpose: "Squad availability, fixture and contract briefings.",
    status: lit(ctx, "aiops_agents", "status") ?? "active",
  }, S);
  if (agent) {
    const aid = idOf(agent);
    const queries: [string, string][] = [
      ["Which players are unavailable for MW6 and why?", "Tiago Mendes (injury rehab), Bruno Carvalho (awaiting clearance), Carlos Rocha (suspension)."],
      ["Summarise fixture congestion this week", "3 fixtures in 10 days; 2 away trips booked."],
      ["Which contracts expire before January?", "Nuno Barros expires 2027-01-31."],
      ["Draft a press statement for the injury update", "Statement drafted pending medical sign-off."],
      ["What budget lines are over 50% committed?", "Player wages 56%, transfers 80%."],
    ];
    for (let i = 0; i < queries.length; i++) {
      const [q, a] = queries[i]!;
      await ins(db, ctx, "aiops_queries", {
        title: q.slice(0, 80),
        agent_id: aid,
        user_id: ctx.staff[0]?.id ?? null,
        question: q,
        answer: a,
        status: lit(ctx, "aiops_queries", "status") ?? "answered",
      }, S, i);
    }
    for (let i = 0; i < 3; i++) {
      await ins(db, ctx, "aiops_briefings", {
        title: ["Daily football briefing", "Weekly performance briefing", "Matchweek readiness briefing"][i]!,
        period_on: "2026-09-22",
        content: "Demo briefing content.",
        status: lit(ctx, "aiops_briefings", "status") ?? "published",
      }, S, i);
    }
    await ins(db, ctx, "aiops_suggestions", {
      title: "Rotate CM pair for fixture congestion",
      agent_id: aid,
      rationale: "Three fixtures in ten days; rotation reduces injury risk.",
      explanation: "Suggested rotation based on load data.",
      category: "squad_rotation",
      status: lit(ctx, "aiops_suggestions", "status", [/new|open|pending/i]) ?? "new",
    }, S);
  }

  await ins(db, ctx, "autom_automation_rules", {
    title: "Auto-flag expiring contracts <90 days",
    trigger_event: "contract.expiry_check",
    definition: {
      action: {
        type: "send_notification",
        params: {
          title: "Contract expiry check",
          body: "Review player contracts expiring within 90 days.",
        },
      },
    },
    status: lit(ctx, "autom_automation_rules", "status") ?? "active",
  }, S);
  await ins(db, ctx, "autom_proposed_actions", {
    title: "Notify contracts team — Barros expiry",
    action_type: "notification",
    payload: { player: "Nuno Barros", expires: "2027-01-31" },
    status: lit(ctx, "autom_proposed_actions", "status", [/proposed|pending/i]) ?? "proposed",
  }, S);
  await ins(db, ctx, "autom_workflow_runs", {
    title: "Workflow run — contract expiry check",
    started_at: "2026-09-22T06:00:00Z",
    finished_at: "2026-09-22T06:01:00Z",
    status: lit(ctx, "autom_workflow_runs", "status") ?? "completed",
  }, S);

  // Shared operations: approvals workflow with steps + decision.
  const approval = await ins(db, ctx, "shared_approvals", {
    title: "Sign off — MW6 squad list",
    description: "Approve matchday squad selection for Matchweek 6",
    status: lit(ctx, "shared_approvals", "status", [/pending|submitted|awaiting/i]) ?? "pending",
    requested_by_user_id: ctx.staff[9]?.id ?? null,
    payload: { fixture: "next_scheduled" },
    source_module: "fixture-matchweek-manager",
    source_ref: "mw6",
  }, S);
  if (approval) {
    const aid = idOf(approval);
    const step1 = await ins(db, ctx, "shared_approval_steps", {
      approval_id: aid,
      step_order: 1,
      name: "Head coach review",
      approver_user_id: ctx.staff[0]?.id ?? null,
      required_approvals: 1,
      status: lit(ctx, "shared_approval_steps", "status", [/completed|approved/i]) ?? "completed",
    }, S);
    await ins(db, ctx, "shared_approval_steps", {
      approval_id: aid,
      step_order: 2,
      name: "Director of football sign-off",
      approver_user_id: ctx.staff[0]?.id ?? null,
      required_approvals: 1,
      status: lit(ctx, "shared_approval_steps", "status", [/pending|awaiting/i]) ?? "pending",
    }, S, 1);
    if (step1) {
      await ins(db, ctx, "shared_approval_decisions", {
        approval_id: aid,
        step_id: idOf(step1),
        decided_by_user_id: ctx.staff[0]?.id ?? null,
        decision: "approved",
        notes: "Squad list approved by head coach.",
      }, S);
    }
  }
  await ins(db, ctx, "shared_approval_policies", {
    name: "Squad list requires DoF sign-off",
    source_module: "fixture-matchweek-manager",
    min_amount: null,
    active: true,
  }, S);

  await ins(db, ctx, "shared_tasks", {
    title: "Confirm away travel manifests — MW6",
    description: "Verify traveller manifests for both away trips.",
    status: lit(ctx, "shared_tasks", "status", [/open|pending/i]) ?? "open",
    priority: "high",
    assignee_user_id: ctx.staff[9]?.id ?? null,
    created_by_user_id: ctx.staff[13]?.id ?? null,
    due_on: "2026-09-24",
    source_module: "travel-logistics-management",
  }, S);
  await ins(db, ctx, "shared_calendar_events", {
    title: "Matchweek 6 — matchday",
    event_type: "match",
    starts_at: "2026-09-26T17:00:00Z",
    ends_at: "2026-09-26T19:00:00Z",
    location: "Demo Stadium",
    source_module: "fixture-matchweek-manager",
    status: lit(ctx, "shared_calendar_events", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "shared_documents", {
    title: "Season playing philosophy",
    category: "tactical",
    storage_key: "demo/philosophy-2026.pdf",
    content_type: "application/pdf",
    size_bytes: 204800,
    classification: "internal",
    uploaded_by_user_id: ctx.staff[0]?.id ?? null,
    version: 1,
  }, S);
  await ins(db, ctx, "shared_notifications", {
    recipient_user_id: ctx.staff[0]?.id ?? null,
    type: "approval_request",
    title: "Pending approval — MW6 squad list",
    body: "A squad list approval is awaiting your sign-off.",
    source_module: "shared-operations",
    source_ref: "mw6",
    channel: "in_app",
  }, S);
  await ins(db, ctx, "notifications", {
    recipient_type: "staff",
    recipient_id: ctx.staff[0]?.id ?? null,
    channel: "email",
    template: "approval_reminder",
    subject: "Pending approval",
    body: "You have a pending approval request.",
    status: lit(ctx, "notifications", "status") ?? "queued",
  }, S);

  // Command centre.
  await ins(db, ctx, "cmd_widgets", {
    title: "Injuries widget",
    widget_type: "injury_list",
    config: { max_items: 10 },
    owner_id: ctx.staff[5]?.id ?? null,
    status: lit(ctx, "cmd_widgets", "status") ?? "active",
  }, S);
  await ins(db, ctx, "cmd_kpis", {
    name: "Squad availability KPI",
    metric_key: "squad_availability_pct",
    target_value: 90,
    current_value: 84,
    period: "weekly",
    status: lit(ctx, "cmd_kpis", "status") ?? "active",
  }, S);
  await ins(db, ctx, "cmd_briefings", {
    title: "Command centre daily briefing",
    briefing_date: "2026-09-22",
    summary: "3 injuries, 1 suspension, 2 pending approvals.",
    audience_role: "head_coach",
    status: lit(ctx, "cmd_briefings", "status") ?? "published",
  }, S);
  await ins(db, ctx, "cmd_reports", {
    title: "Weekly command centre overview",
    report_type: "overview",
    period_start: "2026-09-15",
    period_end: "2026-09-21",
    parameters: { demo: true },
    status: lit(ctx, "cmd_reports", "status") ?? "published",
  }, S);
  await ins(db, ctx, "cmd_calendar_events", {
    title: "Board meeting — October",
    starts_at: "2026-10-15T14:00:00Z",
    module_ref: "governance",
    location: "Demo Club Offices",
    status: lit(ctx, "cmd_calendar_events", "status") ?? "scheduled",
  }, S);
  await ins(db, ctx, "cmd_notifications", {
    title: "Contract expiry alert",
    body: "Nuno Barros contract expires 2027-01-31.",
    recipient_id: ctx.staff[0]?.id ?? null,
    severity: "warning",
    status: lit(ctx, "cmd_notifications", "status") ?? "unread",
  }, S);
  for (const [domain, key, label] of [
    ["position", "ST", "Striker"],
    ["injury_type", "muscle", "Muscle injury"],
    ["notice_type", "fine", "Fine"],
  ] as [string, string, string][]) {
    await ins(db, ctx, "cmd_reference_data", {
      domain,
      key,
      label,
      sort_order: 1,
      attributes: { demo: true },
      active: true,
    }, S);
  }

  // Dependencies & department management.
  const depTask = await ins(db, ctx, "dep_event_types", {
    title: "Event type — injury reported",
    event_key: "injury.reported",
    source_module: "injury-management-rehabilitation",
    status: lit(ctx, "dep_event_types", "status") ?? "active",
  }, S);
  await ins(db, ctx, "dep_dependencies", {
    title: "Medical clearance blocks matchday squad",
    to_task_id: idOf(depTask) || null,
    status: lit(ctx, "dep_dependencies", "status") ?? "active",
  }, S);
  await ins(db, ctx, "dep_dependency_rules", {
    title: "Rule — suspension blocks eligibility",
    event_type_id: idOf(depTask) || null,
    task_template: "block_selection",
    status: lit(ctx, "dep_dependency_rules", "status") ?? "active",
  }, S);
  await ins(db, ctx, "dep_occurrences", {
    title: "Occurrence — injury reported MW4",
    event_type_id: idOf(depTask) || null,
    occurred_at: "2026-09-13T15:00:00Z",
    status: lit(ctx, "dep_occurrences", "status") ?? "resolved",
  }, S);
  const fromDept = ctx.departments.get("Medical & Performance");
  const toDept = ctx.departments.get("Football Operations");
  await ins(db, ctx, "dept_cross_department_requests", {
    from_department_id: fromDept ?? null,
    to_department_id: toDept ?? null,
    title: "Request — medical report for contracts",
    due_on: "2026-10-01",
    status: lit(ctx, "dept_cross_department_requests", "status", [/open|pending/i]) ?? "open",
  }, S);
  await ins(db, ctx, "dept_objectives", {
    department_id: toDept ?? null,
    title: "Objective — top-half finish",
    due_on: "2027-05-31",
    status: lit(ctx, "dept_objectives", "status") ?? "active",
  }, S);
  await ins(db, ctx, "dept_responsibilities", {
    department_id: ctx.departments.get("Academy & Youth Development") ?? null,
    title: "U18 graduation pathway",
    description: "Responsible for U18-to-U21 transitions.",
  }, S);

  // Impact engine: a match-specific change workflow. The change
  // event points at a real seeded fixture via source_entity_id so
  // the fixture workspace Changes tab can find it; the assessment,
  // affected modules and action plans mirror what the engine
  // generates from the seeded fixture impact rules.
  const impactFixture = ctx.fixtures.find((f) => f.status === "scheduled") ?? ctx.fixtures[0];
  const change = await ins(db, ctx, "impact_change_events", {
    title: `fixt.fixture.rescheduled (${impactFixture?.label ?? "fixture"})`,
    source_module: "fixture-matchweek-manager",
    source_ref: `demo-fixture-reschedule-${impactFixture?.id ?? "none"}`,
    source_entity_id: impactFixture?.id ?? null,
    change_type: "fixture.rescheduled",
    occurred_at: "2026-09-01T00:00:00Z",
    status: lit(ctx, "impact_change_events", "status") ?? "assessed",
  }, S);
  if (change) {
    const assessment = await ins(db, ctx, "impact_impact_assessments", {
      change_event_id: idOf(change),
      summary: "A fixture change requires operational review.",
      severity: "high",
      status: lit(ctx, "impact_impact_assessments", "status") ?? "completed",
    }, S);
    if (assessment) {
      const affectedSpecs: [string, string, string][] = [
        ["travel-logistics-management", "Travel and accommodation arrangements may no longer match the fixture.", "Reconfirm departure, arrival and accommodation."],
        ["facilities-infrastructure-maintenance", "Venue access and preparation may need to be rescheduled.", "Reconfirm venue access and preparation."],
        ["kit-equipment-management", "Equipment transport and preparation deadlines may have changed.", "Update the equipment transport plan."],
        ["match-officials-competition-administration", "Officials and competition arrangements may need confirmation.", "Reconfirm match officials and competition arrangements."],
        ["communication-internal-collaboration", "Squad and staff need the revised match information.", "Notify relevant staff and squad members."],
      ];
      for (const [moduleKey, impactDescription, requiredAction] of affectedSpecs) {
        await ins(db, ctx, "impact_affected_modules", {
          assessment_id: idOf(assessment),
          module_key: moduleKey,
          impact_description: impactDescription,
          required_action: requiredAction,
          status: lit(ctx, "impact_affected_modules", "status") ?? "identified",
        }, S);
      }
      const planTitles = [
        "Reconfirm travel and accommodation",
        "Confirm venue access and preparation",
        "Update kit and equipment transport",
        "Reconfirm match officials",
        "Notify squad and staff of revised details",
      ];
      for (const title of planTitles) {
        await ins(db, ctx, "impact_action_plans", {
          assessment_id: idOf(assessment),
          title,
          owner_id: ctx.staff[0]?.id ?? null,
          due_on: "2026-09-30",
          status: lit(ctx, "impact_action_plans", "status", [/open|pending/i]) ?? "open",
        }, S);
      }
    }
  }
  // Fixture impact rules mirror the module seed so the engine can
  // react to real fixt.* outbox events even before seeds run. Keep
  // the actions payload in sync with
  // features/change-impact-engine/database/seeds/fixture-impact-rules.seed.ts
  // (department ownership + kickoff-relative deadlines). Rules are
  // only inserted when no active rule already covers the trigger -
  // the module seed and this fallback must never duplicate.
  const fixtureRuleActions = JSON.stringify({
    createAssessment: true,
    summary: "A fixture change requires operational review.",
    severity: "high",
    affectedModules: [
      { moduleKey: "travel-logistics-management", impactDescription: "Travel and accommodation arrangements may no longer match the fixture.", requiredAction: "Reconfirm departure, arrival and accommodation." },
      { moduleKey: "facilities-infrastructure-maintenance", impactDescription: "Venue access and preparation may need to be rescheduled.", requiredAction: "Reconfirm venue access and preparation." },
      { moduleKey: "kit-equipment-management", impactDescription: "Equipment transport and preparation deadlines may have changed.", requiredAction: "Update the equipment transport plan." },
      { moduleKey: "match-officials-competition-administration", impactDescription: "Officials and competition arrangements may need confirmation.", requiredAction: "Reconfirm match officials and competition arrangements." },
      { moduleKey: "communication-internal-collaboration", impactDescription: "Squad and staff need the revised match information.", requiredAction: "Notify relevant staff and squad members." },
    ],
    actionPlans: [
      { title: "Reconfirm travel and accommodation", departmentKey: "travel", daysBeforeKickoff: 3 },
      { title: "Confirm venue access and preparation", departmentKey: "facilities", daysBeforeKickoff: 2 },
      { title: "Update kit and equipment transport", departmentKey: "kit-equipment", daysBeforeKickoff: 2 },
      { title: "Reconfirm match officials", departmentKey: "match-administration", daysBeforeKickoff: 5 },
      { title: "Notify squad and staff of revised details", departmentKey: "communications", daysBeforeKickoff: 1 },
    ],
  });
  for (const trigger of ["fixture.rescheduled", "fixture.kickoff_changed", "fixture.postponed"]) {
    const existing = await db.query<{ id: string }>(
      `SELECT id::text AS id FROM impact_rules
        WHERE club_id = $1 AND trigger_event = $2 AND status = 'active'
        LIMIT 1`,
      [ctx.clubId, trigger],
    );
    if (existing.rows.length > 0) continue;
    await ins(db, ctx, "impact_rules", {
      name: `Fixture ${trigger.split(".")[1]} — operational review`,
      trigger_event: trigger,
      condition: {},
      actions: fixtureRuleActions,
      status: lit(ctx, "impact_rules", "status") ?? "active",
    }, S);
  }
  await ins(db, ctx, "impact_rules", {
    name: "Contract expiry impacts registration",
    trigger_event: "contract.expiring",
    condition: { days_to_expiry: 90 },
    actions: JSON.stringify(["notify_contracts", "flag_registration"]),
    status: lit(ctx, "impact_rules", "status") ?? "active",
  }, S);
  await ins(db, ctx, "impact_workflow_templates", {
    name: "New signing onboarding",
    trigger_event: "contract.signed",
    steps: JSON.stringify(["medical", "registration", "kit", "facilities"]),
    status: lit(ctx, "impact_workflow_templates", "status") ?? "active",
  }, S);
  await ins(db, ctx, "impact_workflow_runs", {
    title: "Workflow run — impact assessment",
    subject_ref: "coach-change-2026",
    started_at: "2026-09-02T09:00:00Z",
    status: lit(ctx, "impact_workflow_runs", "status") ?? "completed",
  }, S);

  // Integrations.
  await ins(db, ctx, "integration_sync_records", {
    provider: "demo-calendar",
    entity_type: "fixture",
    entity_id: ctx.fixtures[0]?.id ?? null,
    direction: "outbound",
    status: lit(ctx, "integration_sync_records", "status") ?? "synced",
    external_id: "demo-cal-001",
  }, S);
}

// ---------------------------------------------------------------------------
// 16. Discipline, matchday ops, competition admin, season planning
// ---------------------------------------------------------------------------

async function seedOperations(db: Client, ctx: ScenarioContext): Promise<void> {
  const S = "operations";
  const suspended = byRole(ctx, "suspended");
  const injured = byRole(ctx, "injured_rehab");
  const playedFix = ctx.fixtures.find((f) => f.status === "played");

  // Discipline — category must exist before incidents reference it.
  const cat = await ins(db, ctx, "disc_categories", {
    name: "On-pitch dissent",
    category_group: "conduct",
    default_amount: 250,
    status: lit(ctx, "disc_categories", "status") ?? "active",
  }, S);
  const discPol = await ins(db, ctx, "disc_policies", {
    title: "Disciplinary policy 2026/27",
    version: "2.0",
    effective_from: "2026-07-01",
    status: lit(ctx, "disc_policies", "status") ?? "active",
  }, S);
  if (cat) {
    const incident = await ins(db, ctx, "disc_incidents", {
      player_id: ctx.players[9]?.id ?? null,
      category_id: idOf(cat),
      occurred_on: "2026-09-13",
      description: "Dissent toward officials after MW4.",
      status: lit(ctx, "disc_incidents", "status", [/under_review|open/i]) ?? "under_review",
    }, S);
    if (incident) {
      const san = await ins(db, ctx, "disc_sanctions", {
        incident_id: idOf(incident),
        sanction_type: "fine",
        proposed_amount: 500,
        currency: "EUR",
        status: lit(ctx, "disc_sanctions", "status", [/issued|active/i]) ?? "issued",
      }, S);
      if (san) {
        await ins(db, ctx, "disc_sanction_notifications", {
          sanction_id: idOf(san),
          sent_at: "2026-09-16T10:00:00Z",
          channel: "email",
        }, S);
        await ins(db, ctx, "disc_appeals", {
          sanction_id: idOf(san),
          grounds: "Sanction disproportionate.",
          status: lit(ctx, "disc_appeals", "status", [/submitted|open/i]) ?? "submitted",
        }, S);
        await ins(db, ctx, "disc_exemptions", {
          player_id: ctx.players[9]?.id ?? null,
          sanction_id: idOf(san),
          reason: "First offence — warning only recommended.",
          status: lit(ctx, "disc_exemptions", "status", [/pending|requested/i]) ?? "pending",
        }, S);
      }
    }
    if (discPol) {
      await ins(db, ctx, "disc_categories", {
        name: "Professional conduct",
        category_group: "conduct",
        policy_id: idOf(discPol),
        status: lit(ctx, "disc_categories", "status") ?? "active",
      }, S, 1);
    }
  }
  await ins(db, ctx, "disc_fine_fund_entries", {
    entry_type: "contribution",
    amount: 500,
    purpose: "Fine fund — community contribution",
  }, S);
  await ins(db, ctx, "disc_reports", {
    title: "Monthly discipline report — September",
    period_start: "2026-09-01",
    period_end: "2026-09-30",
    status: lit(ctx, "disc_reports", "status") ?? "published",
  }, S);

  // Eligibility extras.
  await ins(db, ctx, "elig_reports", {
    title: "Eligibility audit — MW5",
    fixture_id: playedFix?.id ?? null,
    status: lit(ctx, "elig_reports", "status") ?? "published",
  }, S);
  await ins(db, ctx, "elig_internal_restrictions", {
    player_id: injured?.id ?? null,
    restriction_type: "no_matchday",
    reason: "medical",
    starts_on: "2026-09-07",
    ends_on: "2026-09-28",
    status: lit(ctx, "elig_internal_restrictions", "status", [/active/i]) ?? "active",
    approval_status: lit(ctx, "elig_internal_restrictions", "approval_status", [/approved/i]) ?? "approved",
  }, S);
  if (suspended && ctx.fixtures.find((f) => f.status === "scheduled")) {
    // suspension_id is required — reuse the suspension created in seedMedical
    // by looking it up via demo_seed_records? Simpler: create appeal against
    // the suspension found by player_id.
    const susRow = await db.query<{ id: string }>(
      `SELECT id::text AS id FROM elig_suspensions
        WHERE club_id=$1 AND player_id=$2 ORDER BY created_at DESC LIMIT 1`,
      [ctx.clubId, suspended.id],
    );
    const susId = susRow.rows[0]?.id;
    if (susId) {
      await ins(db, ctx, "elig_appeals", {
        suspension_id: susId,
        deadline_on: "2026-09-25",
        filed_on: "2026-09-22",
        status: lit(ctx, "elig_appeals", "status", [/submitted|under_review/i]) ?? "submitted",
      }, S);
    }
  }

  // Matchday ops.
  const nextFix = ctx.fixtures.find((f) => f.status === "scheduled");
  if (nextFix) {
    const plan = await ins(db, ctx, "mday_matchday_plans", {
      title: `Matchday plan — ${nextFix.label}`,
      fixture_id: nextFix.id,
      starts_at: nextFix.kickoff,
      status: lit(ctx, "mday_matchday_plans", "status", [/draft|in_progress/i]) ?? "draft",
    }, S);
    if (plan) {
      for (let i = 0; i < 3; i++) {
        await ins(db, ctx, "mday_checklist_items", {
          title: ["Confirm team sheet submitted", "Stewards briefing complete", "Medical cover confirmed"][i]!,
          plan_id: idOf(plan),
          owner_id: ctx.staff[i]?.id ?? null,
          due_at: nextFix.kickoff,
          status: lit(ctx, "mday_checklist_items", "status", i === 1 ? [/completed/i] : [/pending|open/i]) ?? (i === 1 ? "completed" : "pending"),
        }, S, i);
      }
    }
    await ins(db, ctx, "mday_incidents", {
      title: "Pitch advertising fault — LED board",
      fixture_id: nextFix.id,
      severity: "low",
      location: "Demo Stadium",
      occurred_at: nextFix.kickoff,
      status: lit(ctx, "mday_incidents", "status", [/reported|open/i]) ?? "reported",
    }, S);
  }
  await ins(db, ctx, "mday_emergency_procedures", {
    title: "Emergency evacuation procedure",
    procedure_type: "evacuation",
    document_key: "mday/evacuation.pdf",
    status: lit(ctx, "mday_emergency_procedures", "status") ?? "active",
  }, S);

  // Competition admin extras.
  for (let i = 0; i < 4; i++) {
    const f = ctx.fixtures[i]!;
    await ins(db, ctx, "comp_match_documents", {
      fixture_id: f.id,
      doc_type: "match_report",
      file_ref: `demo/reports/${f.id}.pdf`,
      status: lit(ctx, "comp_match_documents", "status") ?? "submitted",
    }, S, i);
  }
  if (suspended && playedFix) {
    await ins(db, ctx, "comp_disciplinary_notices", {
      player_id: suspended.id,
      notice_ref: "CDN-2026-014",
      issued_on: "2026-09-14",
      status: lit(ctx, "comp_disciplinary_notices", "status") ?? "issued",
    }, S);
  }
  await ins(db, ctx, "comp_admin_reports", {
    title: "Competition admin report — September",
    period_start: "2026-09-01",
    period_end: "2026-09-30",
    status: lit(ctx, "comp_admin_reports", "status") ?? "published",
  }, S);
  await ins(db, ctx, "comp_deadlines", {
    title: "Registration deadline — winter window",
    due_on: "2027-01-31",
    status: lit(ctx, "comp_deadlines", "status", [/open|upcoming/i]) ?? "upcoming",
  }, S);
  await ins(db, ctx, "comp_competition_rules", {
    competition: "Demo Premier Division",
    // Matchday eligibility only resolves competition requirements
    // from ACTIVE rules; a draft rule leaves every player
    // "unverified" and impossible to approve. squad.size is the
    // catalogue key squadSizeLimits understands.
    rule_key: "squad.size",
    version: "2026/27",
    rule_data: { min: 11, max: 30 },
    status:
      lit(ctx, "comp_competition_rules", "status", [/^active$/]) ?? "active",
    competition_id: ctx.competitionId || null,
  }, S);
  await ins(db, ctx, "comp_correspondence", {
    subject: "Fixture scheduling query — MW7",
    direction: "outbound",
    sent_on: "2026-09-21",
    content_ref: "demo/comp/correspondence-mw7.pdf",
  }, S);
  if (playedFix) {
    const notice = await db.query<{ id: string }>(
      `SELECT id::text AS id FROM comp_disciplinary_notices
        WHERE club_id=$1 ORDER BY created_at DESC LIMIT 1`,
      [ctx.clubId],
    );
    const nid = notice.rows[0]?.id;
    if (nid) {
      await ins(db, ctx, "comp_appeal_deadlines", {
        notice_id: nid,
        due_on: "2026-10-05",
        status: lit(ctx, "comp_appeal_deadlines", "status") ?? "open",
      }, S);
    }
  }
  if (ctx.matchweekIds[0]) {
    // Pending sign-offs must not carry decision audit fields - the
    // generic filler would otherwise stamp decided_by/decided_at on
    // rows that were never attested.
    const mwSignoff1 =
      lit(ctx, "fixt_matchweek_signoffs", "status", [/pending|signed/i]) ??
      "pending";
    await ins(db, ctx, "fixt_matchweek_signoffs", {
      matchweek_id: ctx.matchweekIds[1] ?? ctx.matchweekIds[0],
      department: "medical",
      status: mwSignoff1,
      ...(mwSignoff1 === "pending"
        ? { decided_by: null, decided_at: null }
        : {}),
    }, S, 1);
    await ins(db, ctx, "fixt_matchweek_signoffs", {
      matchweek_id: ctx.matchweekIds[2] ?? ctx.matchweekIds[0],
      department: "travel",
      status: lit(ctx, "fixt_matchweek_signoffs", "status", [/pending/i]) ?? "pending",
      decided_by: null,
      decided_at: null,
    }, S, 2);
  }
  const sched = ctx.fixtures.find((f) => f.status === "scheduled");
  if (sched) {
    await ins(db, ctx, "fixt_kickoff_changes", {
      fixture_id: sched.id,
      previous_kickoff: sched.kickoff,
      new_kickoff: new Date(new Date(sched.kickoff).getTime() + 3600000).toISOString(),
      reason: "TV scheduling",
      status: lit(ctx, "fixt_kickoff_changes", "status") ?? "approved",
    }, S);
  }

  // Season planning.
  for (const [title, key] of [
    ["Season objective — qualify for Europe", "objective"],
    ["Initiative — youth integration pathway", "initiative"],
    ["Squad plan — 2026/27 recruitment", "squad_plan"],
    ["Season review — pre-season", "review"],
  ] as [string, string][]) {
    const table =
      key === "objective" ? "season_objectives"
      : key === "initiative" ? "season_initiatives"
      : key === "squad_plan" ? "season_squad_plans"
      : "season_reviews";
    await ins(db, ctx, table, {
      title,
      season_id: ctx.seasonId || null,
      status: lit(ctx, table, "status") ?? "active",
      ...(key === "review" ? { review_type: "pre_season", findings: "Squad ready for season." } : {}),
      ...(key === "squad_plan" ? { position: "all" } : {}),
      ...(key === "initiative" ? { owner_id: ctx.staff[0]?.id ?? null, due_on: "2027-06-30" } : {}),
    }, S);
  }
  await ins(db, ctx, "season_calendar_entries", {
    title: "Transfer window opens — winter",
    season_id: ctx.seasonId || null,
    entry_type: "deadline",
    starts_on: "2027-01-02",
    ends_on: "2027-01-31",
    status: lit(ctx, "season_calendar_entries", "status") ?? "scheduled",
  }, S);
}

// ---------------------------------------------------------------------------
// 17. Player 360 coverage: every squad player gets varied records across
//     every module table the profile endpoint aggregates, so the single-
//     player view shows realistic per-player differences instead of the
//     same handful of names everywhere.
// ---------------------------------------------------------------------------

/** Rotating literal picker: prefers rows matching `prefs`, then rotates. */
function litAt(
  ctx: ScenarioContext,
  table: string,
  column: string,
  i: number,
  prefs: RegExp[] = [],
): string | null {
  const lits = ctx.infos.get(table)?.checkLiterals.get(column);
  if (!lits || lits.length === 0) return null;
  const pool = prefs.length
    ? lits.filter((l) => prefs.some((p) => p.test(l)))
    : lits;
  const use = pool.length > 0 ? pool : lits;
  return use[i % use.length]!;
}

function isoDay(base: string, offset: number): string {
  return new Date(new Date(base).getTime() + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}

function isoTs(base: string, offsetDays: number, hour = 10): string {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

/** Distinct player_ids already present in a player-linked table. */
async function playersWithRows(
  db: Client,
  table: string,
  clubId: string,
  column = "player_id",
): Promise<Set<string>> {
  const r = await db.query<{ id: string }>(
    `SELECT DISTINCT ${column}::text AS id FROM ${table}
      WHERE club_id=$1 AND ${column} IS NOT NULL`,
    [clubId],
  );
  return new Set(r.rows.map((x) => x.id));
}

async function idsOf(
  db: Client,
  table: string,
  clubId: string,
): Promise<string[]> {
  const r = await db.query<{ id: string }>(
    `SELECT id::text AS id FROM ${table} WHERE club_id=$1
      ORDER BY created_at NULLS LAST LIMIT 20`,
    [clubId],
  );
  return r.rows.map((x) => x.id);
}

/** Existing "a|b" column pairs, for skipping UNIQUE-constrained links. */
async function pairsOf(
  db: Client,
  table: string,
  colA: string,
  colB: string,
  clubId: string,
): Promise<Set<string>> {
  const r = await db.query<{ a: string; b: string }>(
    `SELECT ${colA}::text AS a, ${colB}::text AS b FROM ${table} WHERE club_id=$1`,
    [clubId],
  );
  return new Set(r.rows.map((x) => `${x.a}|${x.b}`));
}

export async function seedPlayer360(
  db: Client,
  ctx: ScenarioContext,
): Promise<void> {
  const S = "player360";
  const players = ctx.players;
  if (players.length === 0) return;

  const played = ctx.fixtures.filter((f) => f.status === "played");
  const scheduled = ctx.fixtures.filter((f) => f.status === "scheduled");
  const selFixture = scheduled[1] ?? scheduled[0] ?? played[0];
  const mdFixture = scheduled[2] ?? scheduled[1] ?? selFixture;
  const TODAY = "2026-12-17";

  let n = 0;
  const next = () => n++;

  // Reference rows the coverage needs; create anchors when the earlier
  // scenario steps did not (e.g. standalone reruns).
  let coachSessionIds = await idsOf(db, "coach_sessions", ctx.clubId);
  if (coachSessionIds.length === 0) {
    for (let i = 0; i < 3; i++) {
      const row = await ins(db, ctx, "coach_sessions", {
        title: `Demo conditioning session ${i + 1}`,
        session_date: isoDay(TODAY, -21 + i * 7),
        status: lit(ctx, "coach_sessions", "status") ?? "completed",
      }, S, i);
      if (row) coachSessionIds.push(idOf(row));
    }
  }
  let gamePlanIds = await idsOf(db, "tact_game_plans", ctx.clubId);
  if (gamePlanIds.length === 0) {
    for (let i = 0; i < 2; i++) {
      const row = await ins(db, ctx, "tact_game_plans", {
        title: `Demo game plan ${i + 1}`,
        status: lit(ctx, "tact_game_plans", "status") ?? "active",
      }, S, i);
      if (row) gamePlanIds.push(idOf(row));
    }
  }
  // Fitness tests anchor the per-player results below.
  const perfTestIds: string[] = [];
  const existingTests = await idsOf(db, "perf_fitness_tests", ctx.clubId);
  perfTestIds.push(...existingTests.slice(0, 3));
  const testDefs: [string, string][] = [
    ["Yo-Yo IR1 — October block", isoDay(TODAY, -30)],
    ["30m sprint test — November block", isoDay(TODAY, -14)],
    ["Beep test — December block", isoDay(TODAY, -3)],
  ];
  for (let i = perfTestIds.length; i < 3; i++) {
    const [testName, on] = testDefs[i]!;
    const row = await ins(db, ctx, "perf_fitness_tests", {
      test_name: testName,
      scheduled_on: on,
      status: lit(ctx, "perf_fitness_tests", "status") ?? "completed",
    }, S, i);
    if (row) perfTestIds.push(idOf(row));
  }

  // Squad player details feed the academy identity rows below; the
  // profile joins academy tables on the squad player's id because
  // promoted players share it across both namespaces.
  const squadInfoRows = await db.query<{
    id: string;
    full_name: string;
    position: string | null;
    squad_number: number | null;
    date_of_birth: string | null;
    nationality: string | null;
  }>(
    `SELECT id::text AS id, full_name, position, squad_number,
            date_of_birth::text AS date_of_birth, nationality
       FROM squad_players WHERE club_id=$1`,
    [ctx.clubId],
  );
  const squadInfo = new Map(squadInfoRows.rows.map((r) => [r.id, r]));

  let academyTeamIds = ctx.academyTeamIds.length > 0
    ? ctx.academyTeamIds
    : await idsOf(db, "academy_teams", ctx.clubId);
  if (academyTeamIds.length === 0) {
    const defs: [string, string][] = [
      ["Demo Academy U18", "U18"],
      ["Demo Academy U21", "U21"],
    ];
    for (let i = 0; i < defs.length; i++) {
      const [name, age] = defs[i]!;
      const row = await ins(db, ctx, "academy_teams", {
        name,
        age_group: age,
        season: "2026/27",
        status: lit(ctx, "academy_teams", "status") ?? "active",
      }, S, i);
      if (row) academyTeamIds.push(idOf(row));
    }
  }

  const staffIds = await idsOf(db, "hr_staff", ctx.clubId);
  const coachIds = ctx.academyCoachIds.length > 0
    ? ctx.academyCoachIds
    : await idsOf(db, "academy_coaches", ctx.clubId);
  const assessorIds = coachIds.length > 0 ? coachIds : staffIds;
  const recorderIds = staffIds.length > 0 ? staffIds : assessorIds;

  // Academy training sessions back the attendance_records rows. Each
  // player needs a distinct session per record because of the
  // UNIQUE(session_id, player_id) constraint.
  const sessionIds = await idsOf(db, "training_sessions", ctx.clubId);
  while (sessionIds.length < 6) {
    const k = sessionIds.length;
    const starts = new Date(Date.UTC(2026, 8, 7 + k * 4, 9 + (k % 3), 0));
    const row = await ins(db, ctx, "training_sessions", {
      team_id: academyTeamIds[k % Math.max(academyTeamIds.length, 1)] ?? null,
      title: `Academy training — block ${k + 1}`,
      location: k % 2 === 0 ? "Demo Performance Centre" : "Demo Stadium",
      starts_at: starts.toISOString(),
      ends_at: new Date(starts.getTime() + 90 * 60000).toISOString(),
      status: lit(ctx, "training_sessions", "status", [/completed|scheduled/]) ?? "completed",
      created_by: staffIds[0] ?? undefined,
    }, S, k);
    if (!row) break;
    sessionIds.push(idOf(row));
  }

  const pathwayIds = await idsOf(db, "pathways", ctx.clubId);
  if (pathwayIds.length === 0) {
    const row = await ins(db, ctx, "pathways", {
      name: "Academy progression pathway",
      description: "Youth setup to first-team progression route.",
      stages: JSON.stringify(["U15", "U16", "U17", "U18", "U19", "U21", "First Team"]),
      active: true,
    }, S);
    if (row) pathwayIds.push(idOf(row));
  }
  const templateIds = await idsOf(db, "assessment_templates", ctx.clubId);

  // Fixture pools give every player selection/matchday history across
  // several fixtures instead of a single row on one game.
  type FixtureRef = ScenarioContext["fixtures"][number];
  const uniqFixtureIds = (list: (FixtureRef | undefined)[]): string[] =>
    [...new Set(
      list.filter((f): f is FixtureRef => Boolean(f)).map((f) => f.id),
    )];
  const selPool = uniqFixtureIds([
    selFixture, ...scheduled.slice(0, 2), ...played.slice(0, 2),
  ]);
  const mdPool = uniqFixtureIds([
    mdFixture, ...scheduled.slice(1, 3), ...played.slice(0, 3),
  ]);

  const AVAIL = ["available", "available", "doubtful", "limited", "unavailable", "injured"];
  const AVAIL_SRC = ["squad", "medical", "performance", "eligibility"];
  // Healthy players never land on 'unavailable'/'injured' here: those
  // states are reserved for players carrying an active complaint, so
  // matchday eligibility does not block the bulk of the squad.
  const HEALTHY_AVAIL = [
    "available", "available", "doubtful", "limited", "available", "restricted",
  ];
  const LOAD_UNITS = ["AU", "AU", "sRPE", "AU", "m"];
  const APPT_TYPES = [
    "physio_review", "injury_screen", "rehab_assessment",
    "concussion_test", "cardiac_screen", "match_day_assessment",
  ];
  const MEETING_TYPES = [
    "one_on_one", "contract_discussion", "welfare_follow_up", "development_review",
    "exit_interview", "media_support",
  ];
  const PERF_TITLES = [
    "Improve aerial duel win rate",
    "Build repeat-sprint capacity",
    "Develop weak-foot distribution",
    "Increase progressive carries",
    "Raise high-speed running volume",
    "Improve pass completion under pressure",
    "Develop set-piece attacking movement",
    "Increase shot conversion in the box",
    "Build recovery between high-intensity efforts",
    "Improve 1v1 defending technique",
  ];
  const DEV_OBJECTIVES = [
    "Improve defensive transition positioning",
    "Develop first-touch under pressure",
    "Increase set-piece delivery quality",
    "Build match fitness for 90 minutes",
    "Develop leadership and on-pitch communication",
    "Improve weak-foot crossing accuracy",
    "Learn positional rotation in midfield",
    "Increase pre-injury screening compliance",
  ];
  const CLUBS = [
    "CF Estoril", "SL Benfica B", "FC Porto U23",
    "Sporting CP B", "Vitória SC", "Boavista FC",
    "Casa Pia AC", "Rio Ave U23", "Gil Vicente", "Estrela Amadora",
  ];
  const INJURY_LOCS = ["hamstring", "knee", "ankle", "groin", "shoulder", "calf", "thigh", "hip"];
  const INJURY_CLASSES = ["grade_1_muscle", "grade_2_muscle", "contusion", "sprain", "strain"];
  const SUSP_REASONS = [
    "violent_conduct", "dissent", "professional_duty", "reckless_challenge",
    "simulation", "fighting", "object_abuse",
  ];
  const TACT_ROLES = [
    "holding_midfielder", "inverted_fullback", "target_forward",
    "wing_back", "playmaker", "ball_winner", "regista",
    "box_crasher", "presser", "wide_provider",
  ];
  const PERMIT_TYPES = ["work", "residence", "sport"];
  const JURISDICTIONS = ["Portugal", "Spain", "France", "Brazil", "USA", "Netherlands"];
  const REG_COMPETITIONS = [
    "Demo Premier Division", "Taça Demo", "Liga Revelação",
  ];
  const CONTACT_POOL: [string, string][] = [
    ["Maria Silva", "mother"], ["José Santos", "father"],
    ["Ana Pereira", "guardian"], ["Carlos Ferreira", "spouse"],
    ["Sofia Rodrigues", "sibling"], ["Miguel Sousa", "uncle"],
    ["Inês Cardoso", "aunt"], ["Ruben Duarte", "family_friend"],
    ["Beatriz Costa", "partner"], ["Hugo Leitão", "brother"],
  ];
  const STAGE_PATH = ["U15", "U16", "U17", "U18", "U19", "U21", "First Team"];
  const ACADEMY_GOALS = [
    "Improve first touch in tight areas",
    "Develop weaker-foot passing",
    "Build aerobic capacity for full matches",
    "Learn defensive transition positioning",
    "Increase shot accuracy from edge of box",
    "Develop leadership and communication",
    "Improve crossing delivery",
    "Build composure in possession",
    "Strengthen set-piece heading",
    "Develop game-reading off the ball",
  ];
  const RECRUIT_POSITIONS = [
    "GK", "RB", "CB", "LB", "RWB", "LWB",
    "CDM", "CM", "CAM", "RW", "LW", "ST",
  ];
  const RECRUIT_LEAGUES = [
    "Nordic league", "Iberian second tier", "Benelux pro league",
    "Eastern European league", "South American league", "North African league",
  ];

  const contracted = await playersWithRows(db, "ctr_contracts", ctx.clubId);
  const suspendedIds = await playersWithRows(db, "elig_suspensions", ctx.clubId);
  const injuredIds = await playersWithRows(db, "injury_injuries", ctx.clubId);
  // academy_players rows are keyed by the squad player's id; skip the
  // identity insert on reruns so the PK does not collide.
  const academyIdentityIds = await playersWithRows(db, "academy_players", ctx.clubId, "id");
  // UNIQUE-guarded link tables: skip pairs that already exist so
  // rerunning the step does not violate their constraints.
  const existingTeamPlayers = await pairsOf(db, "team_players", "team_id", "player_id", ctx.clubId);
  const existingAcademyAttendance = await pairsOf(db, "attendance_records", "session_id", "player_id", ctx.clubId);
  const recruitLinked = await playersWithRows(db, "recruit_targets", ctx.clubId, "squad_player_id");

  for (let i = 0; i < players.length; i++) {
    const p = players[i]!;
    const rid = next();
    const info = squadInfo.get(p.id);
    const fullName = info?.full_name ?? p.name;
    const firstName = fullName.split(" ")[0] ?? p.name;
    const lastName = fullName.split(" ").slice(1).join(" ") || "Player";
    const dob = info?.date_of_birth ?? `19${90 + (i % 8)}-06-15`;
    const squadNumber = info?.squad_number ?? null;
    // Squad roles that imply a current knock get active injury rows;
    // everyone else mostly carries healed history. Players that
    // already have rows from earlier scenario steps are kept
    // consistent by biasing the new rows toward non-active states.
    const alreadyInjured = injuredIds.has(p.id);
    const alreadySuspended = suspendedIds.has(p.id);
    const wantsActiveInjury =
      (/injur|rehab|clearance/i.test(p.role) || (i + 2) % 6 === 0) &&
      !alreadyInjured;

    // -- Squad & availability -------------------------------------------
    // Only one availability report may be 'current' per player: the
    // newest report supersedes earlier ones, otherwise a stale
    // 'unavailable' row would block matchday eligibility forever.
    await db.query(
      `UPDATE squad_availability SET status='superseded'
        WHERE club_id=$1 AND player_id=$2 AND status='current'`,
      [ctx.clubId, p.id],
    );
    await ins(db, ctx, "squad_availability", {
      player_id: p.id,
      availability_status: wantsActiveInjury
        ? (i % 2 === 0 ? "unavailable" : "limited")
        : HEALTHY_AVAIL[i % HEALTHY_AVAIL.length],
      source_module: AVAIL_SRC[i % AVAIL_SRC.length],
      effective_from: isoDay(TODAY, -(i % 12)),
      status: "current",
    }, S, rid);
    if (i % 2 === 0) {
      await ins(db, ctx, "squad_availability", {
        player_id: p.id,
        availability_status: AVAIL[(i + 2) % AVAIL.length],
        source_module: AVAIL_SRC[(i + 1) % AVAIL_SRC.length],
        effective_from: isoDay(TODAY, -(45 + (i % 40))),
        status: "superseded",
      }, S, rid);
    }

    // Reserves membership for a rotating subset (first-team membership
    // already exists for every player from the people step).
    if (i % 4 === 0 && ctx.reservesSquadId) {
      await ins(db, ctx, "squad_memberships", {
        squad_id: ctx.reservesSquadId,
        player_id: p.id,
        joined_on: isoDay(TODAY, -140),
        status: lit(ctx, "squad_memberships", "status") ?? "active",
        depth_order: 100 + i,
      }, S, rid);
    }

    // The people step registers one generic emergency contact per
    // player; add realistic named contacts on top so the section
    // reads like real data.
    const extraContacts = 1 + (i % 2);
    for (let j = 0; j < extraContacts; j++) {
      const [cName, cRel] = CONTACT_POOL[(i * 3 + j * 5) % CONTACT_POOL.length]!;
      await ins(db, ctx, "squad_emergency_contacts", {
        player_id: p.id,
        contact_name: cName,
        relationship: cRel,
        phone: `+351 91${String(1000000 + ((i * 7919 + j * 104729) % 9000000)).slice(0, 7)}`,
      }, S, rid);
    }

    // -- Eligibility & selection -----------------------------------------
    // Every player has selection history across several fixtures and
    // matchday-squad rows with varied approval states.
    for (let j = 0; j < Math.min(selPool.length, 3); j++) {
      await ins(db, ctx, "squad_selections", {
        fixture_id: selPool[j],
        player_id: p.id,
        selection_type: ["starter", "substitute", "bench", "reserve"][(i + j) % 4],
        status: litAt(ctx, "squad_selections", "status", i + j * 7,
          [/confirmed/, /proposed/, /rejected/, /withdrawn/, /selected/]) ?? "proposed",
      }, S, rid);
    }
    for (let j = 0; j < Math.min(mdPool.length, 3); j++) {
      const classification = ["starter", "substitute", "reserve"][(i + j) % 3]!;
      await ins(db, ctx, "fixt_matchday_squads", {
        fixture_id: mdPool[j],
        player_id: p.id,
        // role must stay NULL: fixt_matchday_squads has a partial
        // UNIQUE(club_id, fixture_id, role) index, so any non-null
        // role shared by two players on one fixture collides.
        role: null,
        classification,
        status: litAt(ctx, "fixt_matchday_squads", "status", i + j * 5,
          [/selected/, /bench/, /excluded/, /injured/, /doubtful/]) ?? "selected",
        approval_status: litAt(ctx, "fixt_matchday_squads", "approval_status", i + j * 3,
          [/approved/, /pending/, /rejected/]) ?? "pending",
      }, S, rid);
    }

    // Every player carries at least one suspension on record; players
    // flagged suspended get an active ban, the rest mostly served or
    // overturned history.
    const suspensionCount = 1 + (i % 3 === 0 ? 1 : 0);
    for (let j = 0; j < suspensionCount; j++) {
      const active =
        (p.role === "suspended" || i % 5 === 0) && j === 0 && !alreadySuspended;
      const banned = 1 + ((i + j * 2) % 3);
      const starts = isoDay(TODAY, -(15 + ((i * 7 + j * 11) % 70)));
      await ins(db, ctx, "elig_suspensions", {
        player_id: p.id,
        competition: ["Demo Premier Division", "Taça Demo", "Liga Revelação"][(i + j) % 3],
        reason: SUSP_REASONS[(i + j * 2) % SUSP_REASONS.length],
        matches_banned: banned,
        starts_on: starts,
        ends_on: active
          ? isoDay(TODAY, 4 + ((i + j) % 25))
          : isoDay(starts, banned * 3 + ((i + j) % 4)),
        status: active
          ? (litAt(ctx, "elig_suspensions", "status", i + j * 5,
              [/^active$/]) ?? "active")
          : (litAt(ctx, "elig_suspensions", "status", i + j * 5,
              [/served/, /overturned/, /completed/, /expired/]) ?? "served"),
      }, S, rid);
    }

    // -- Medical ----------------------------------------------------------
    // Every player has injury history; a rotating subset is currently
    // carrying an active complaint, which also drives the medical
    // availability feed below.
    const injuryIds: string[] = [];
    let mainInjuryActive = false;
    let mainInjuryModified = false;
    const injuryCount = 1 + (i % 3 === 0 ? 1 : 0);
    for (let j = 0; j < injuryCount; j++) {
      const occurred = isoDay(TODAY, -(18 + ((i * 37 + j * 53) % 110)));
      const status = litAt(ctx, "injury_injuries", "status", i + j * 13,
        wantsActiveInjury && j === 0
          ? [/reported/, /assessing/, /rehabilitating/, /modified_training/]
          : [/recovered/, /modified_training/]) ?? "recovered";
      const injury = await ins(db, ctx, "injury_injuries", {
        player_id: p.id,
        occurred_on: occurred,
        location: INJURY_LOCS[(i + j * 2) % INJURY_LOCS.length],
        classification_ref: INJURY_CLASSES[(i + j) % INJURY_CLASSES.length],
        status,
      }, S, rid);
      const injuryId = idOf(injury);
      if (injuryId) injuryIds.push(injuryId);
      if (j === 0) {
        // 'modified_training' is a managed return, not an open
        // complaint: it warns but never blocks matchday selection.
        mainInjuryActive =
          !/recovered|modified_training/.test(status);
        mainInjuryModified = /modified_training/.test(status);
      }
    }
    await ins(db, ctx, "injury_availability", {
      player_id: p.id,
      availability_status: mainInjuryActive
        ? (i % 2 === 0 ? "unavailable" : "limited")
        : mainInjuryModified
          ? "limited"
          : "available",
      effective_from: (mainInjuryActive || mainInjuryModified)
        ? isoDay(TODAY, -(3 + (i % 12)))
        : isoDay(TODAY, -(30 + (i % 45))),
      expected_return_on: mainInjuryActive || mainInjuryModified
        ? isoDay(TODAY, 7 + ((i * 3) % 28))
        : null,
      status: "current",
    }, S, rid);
    if (i % 2 === 0) {
      await ins(db, ctx, "injury_availability", {
        player_id: p.id,
        availability_status: "available",
        effective_from: isoDay(TODAY, -(120 + (i % 60))),
        status: "superseded",
      }, S, rid);
    }
    for (let j = 0; j < injuryIds.length; j++) {
      // Active complaints stay uncleared (pending/withheld) so they
      // block matchday selection; healed injuries are cleared.
      const cstatus = wantsActiveInjury && j === 0
        ? (litAt(ctx, "injury_clearances", "status", i + j * 7,
            [/pending/, /withheld/]) ?? "pending")
        : "cleared";
      await ins(db, ctx, "injury_clearances", {
        injury_id: injuryIds[j],
        player_id: p.id,
        cleared_on: /cleared/.test(cstatus)
          ? isoDay(TODAY, -(2 + ((i + j) % 25)))
          : null,
        status: cstatus,
      }, S, rid);
    }
    if (injuryIds.length === 0) {
      // Injury insert failed: still leave a clearance row so the
      // section is not empty (injury_id resolves to any club injury).
      await ins(db, ctx, "injury_clearances", {
        player_id: p.id,
        status: "pending",
      }, S, rid);
    }
    for (let j = 0; j < 2; j++) {
      const past = j === 0;
      await ins(db, ctx, "medp_appointments", {
        player_id: p.id,
        appointment_type: APPT_TYPES[(i + j * 2) % APPT_TYPES.length],
        scheduled_at: isoTs(TODAY,
          past ? -(5 + ((i * 5 + j * 7) % 40)) : 2 + ((i * 3 + j) % 20),
          8 + ((i + j) % 8)),
        status: litAt(ctx, "medp_appointments", "status", i + j * 3,
          past
            ? [/completed/, /cancelled/, /no_show/]
            : [/scheduled/, /confirmed/, /requested/]) ?? (past ? "completed" : "scheduled"),
      }, S, rid);
    }

    // -- Contracts, registration & mobility --------------------------------
    if (!contracted.has(p.id)) {
      const startYear = 2025 + (i % 3);
      const expiring = i % 6 === 0;
      await ins(db, ctx, "ctr_contracts", {
        player_id: p.id,
        title: `Playing contract ${startYear}/${String(startYear + 1).slice(2)} — ${p.name}`,
        starts_on: `${startYear}-07-01`,
        expires_on: expiring ? "2027-06-30" : `${2027 + (i % 3)}-06-30`,
        status: litAt(ctx, "ctr_contracts", "status", i,
          [/active/, /draft/, /approved/, /expired/]),
      }, S, rid);
    }
    if (i % 3 === 0) {
      await ins(db, ctx, "ctr_contracts", {
        player_id: p.id,
        title: `Contract extension — ${p.name}`,
        starts_on: isoDay(TODAY, -(200 + (i % 160))),
        expires_on: isoDay(TODAY, 240 + (i % 220)),
        status: litAt(ctx, "ctr_contracts", "status", i,
          [/active/, /approved/, /draft/, /negotiating/]) ?? "active",
      }, S, rid);
    }
    const regRows: [string, string][] = [
      [`Federation registration — ${p.name}`, "Demo Premier Division"],
      [`Competition registration — ${p.name}`, REG_COMPETITIONS[(i + 1) % REG_COMPETITIONS.length]!],
    ];
    for (let j = 0; j < 2; j++) {
      const [title, competition] = regRows[j]!;
      await ins(db, ctx, "ctr_registrations", {
        player_id: p.id,
        title,
        competition,
        due_on: isoDay(TODAY, (j === 0 ? 8 : 22) + ((i * 7 + j * 13) % 45)),
        // The Demo Premier Division row is always the CURRENT record
        // for that competition (latest effective_from wins), and most
        // players are registered - a rejected registration is an
        // unconditional matchday blocker, so it is kept rare.
        effective_from: j === 0
          ? TODAY
          : isoDay(TODAY, -(30 + ((i * 3 + j) % 60))),
        status: j === 0
          ? i % 9 === 4
            ? (litAt(ctx, "ctr_registrations", "status", i, [/rejected/]) ?? "rejected")
            : i % 4 === 0
              ? (litAt(ctx, "ctr_registrations", "status", i, [/pending|submitted/]) ?? "pending")
              : (litAt(ctx, "ctr_registrations", "status", i, [/registered|approved/]) ?? "registered")
          : litAt(ctx, "ctr_registrations", "status", i + j * 5,
              [/pending/, /submitted/, /registered/, /approved/, /rejected/, /expired/]) ?? "pending",
      }, S, rid);
    }
    const permitCount = 1 + (i % 3 === 0 ? 1 : 0);
    for (let j = 0; j < permitCount; j++) {
      const ptype = PERMIT_TYPES[(i + j) % PERMIT_TYPES.length];
      // An expired/refused permit is an unconditional matchday
      // blocker when it is the player's only permit record, so it
      // is kept to a small rotating slice.
      const expired = i % 9 === 3 && j === 0;
      await ins(db, ctx, "ctr_work_permits", {
        player_id: p.id,
        title: `Work permit — ${p.name} · ${ptype}`,
        permit_type: ptype,
        jurisdiction: JURISDICTIONS[(i * 2 + j) % JURISDICTIONS.length],
        expires_on: expired
          ? isoDay(TODAY, -(15 + (i % 45)))
          : isoDay(TODAY, 60 + ((i * 11 + j * 17) % 260)),
        effective_from: isoDay(TODAY, -(60 + ((i * 5 + j) % 200))),
        status: litAt(ctx, "ctr_work_permits", "status", i + j * 7,
          expired ? [/expired/, /refused/] : [/granted/, /pending/, /approved/]) ?? "granted",
      }, S, rid);
    }
    // Loan and transfer history: mostly completed spells in the past,
    // a rotating slice still active or being negotiated.
    const loanOut = i % 2 === 0;
    const loanPhase = i % 5;
    const loanClub = CLUBS[(i + (loanOut ? 0 : 3)) % CLUBS.length];
    const loanStarts = loanPhase === 0
      ? isoDay(TODAY, 20 + (i % 40))
      : isoDay(TODAY, -(60 + ((i * 17) % 240)));
    const loanEnds = loanPhase === 0
      ? isoDay(TODAY, 200 + (i % 100))
      : loanPhase === 1
        ? isoDay(TODAY, 60 + ((i * 7) % 200))
        : isoDay(TODAY, -(20 + ((i * 5) % 90)));
    await ins(db, ctx, "ctr_loans", {
      player_id: p.id,
      title: `Loan ${loanOut ? "to" : "from"} ${loanClub}`,
      other_club: loanClub,
      starts_on: loanStarts,
      ends_on: loanEnds > loanStarts ? loanEnds : isoDay(loanStarts, 120),
      status: litAt(ctx, "ctr_loans", "status", i,
        loanPhase === 0 ? [/proposed/] : loanPhase === 1 ? [/active/, /approved/] : [/ended/, /completed/]) ?? "ended",
    }, S, rid);
    const transferCount = 1 + (i % 2);
    for (let j = 0; j < transferCount; j++) {
      const direction = j === 0 ? (i % 4 === 0 ? "out" : "in") : "in";
      const otherClub = CLUBS[(i + j * 2 + (direction === "out" ? 1 : 0)) % CLUBS.length];
      await ins(db, ctx, "ctr_transfers", {
        player_id: p.id,
        title: `${direction === "in" ? "Signing" : "Sale"} — ${p.name}`,
        other_club: otherClub,
        direction,
        status: litAt(ctx, "ctr_transfers", "status", i + j * 7,
          j === 0 && direction === "in"
            ? [/completed/, /approved/, /negotiating/]
            : [/completed/, /cancelled/, /rejected/]) ?? "completed",
      }, S, rid);
    }

    // -- Performance & training -------------------------------------------
    for (let t = 0; t < perfTestIds.length; t++) {
      const testId = perfTestIds[t]!;
      await ins(db, ctx, "perf_fitness_results", {
        test_id: testId,
        player_id: p.id,
        result_value: Math.round((8 + ((i * 7 + testId.charCodeAt(0) + t * 11) % 140) / 10) * 10) / 10,
      }, S, rid);
    }
    for (let j = 0; j < 4; j++) {
      await ins(db, ctx, "perf_training_loads", {
        player_id: p.id,
        load_date: isoDay(TODAY, -(3 + j * 4 + (i % 3))),
        load_value: 240 + ((i * 67 + j * 131) % 720),
        load_unit: LOAD_UNITS[(i + j * 2) % LOAD_UNITS.length],
        source_ref: `session-load-${i}-${j}`,
      }, S, rid);
    }
    if (played.length > 0) {
      const perfFixtures = [...new Set([
        played[i % played.length]!.id,
        played[(i * 2 + 1) % played.length]!.id,
        played[(i * 3 + 2) % played.length]!.id,
      ])].slice(0, 3);
      for (const fid of perfFixtures) {
        await ins(db, ctx, "perf_match_summaries", {
          fixture_id: fid,
          player_id: p.id,
          summary_ref: `demo/perf360/${fid}/${p.id}.json`,
        }, S, rid);
      }
    }
    const objectiveCount = 1 + (i % 2);
    for (let j = 0; j < objectiveCount; j++) {
      await ins(db, ctx, "perf_objectives", {
        player_id: p.id,
        title: PERF_TITLES[(i * 2 + j * 5) % PERF_TITLES.length],
        review_on: isoDay(TODAY, (j === 0 ? -15 : 25) + ((i * 5 + j * 11) % 60)),
        status: litAt(ctx, "perf_objectives", "status", i + j * 7,
          [/active/, /achieved/, /dropped/, /completed/, /on_track/]) ?? "active",
      }, S, rid);
    }
    if (coachSessionIds.length > 0) {
      for (let j = 0; j < 3; j++) {
        await ins(db, ctx, "coach_attendance", {
          session_id: coachSessionIds[(i + j) % coachSessionIds.length],
          player_id: p.id,
          status: litAt(ctx, "coach_attendance", "status", i + j * 3,
            [/present/, /late/, /absent/, /excused/, /expected/]) ?? "present",
        }, S, rid);
      }
    }
    const devObjectiveCount = 1 + (i % 2);
    for (let j = 0; j < devObjectiveCount; j++) {
      await ins(db, ctx, "coach_development_objectives", {
        player_id: p.id,
        objective: DEV_OBJECTIVES[(i * 3 + j * 5) % DEV_OBJECTIVES.length],
        review_on: isoDay(TODAY, 30 + ((i * 7 + j * 13) % 120)),
        status: litAt(ctx, "coach_development_objectives", "status", i + j * 7,
          [/active/, /achieved/, /dropped/, /completed/]) ?? "active",
      }, S, rid);
    }

    // -- Welfare, relations & discipline ------------------------------------
    for (let j = 0; j < 2; j++) {
      const past = j === 0;
      await ins(db, ctx, "welf_check_ins", {
        player_id: p.id,
        scheduled_at: isoTs(TODAY,
          past ? -(8 + ((i * 6 + j * 9) % 45)) : 3 + ((i * 4 + j) % 25),
          14 + ((i + j) % 6)),
        status: litAt(ctx, "welf_check_ins", "status", i + j * 5,
          past ? [/completed/, /missed/] : [/scheduled/, /completed/, /missed/]) ?? (past ? "completed" : "scheduled"),
      }, S, rid);
    }
    const meetingCount = 1 + (i % 2);
    for (let j = 0; j < meetingCount; j++) {
      const past = j === 0;
      await ins(db, ctx, "rel_meetings", {
        player_id: p.id,
        meeting_type: MEETING_TYPES[(i + j * 2) % MEETING_TYPES.length],
        scheduled_at: isoTs(TODAY,
          past ? -(4 + ((i * 8 + j * 6) % 35)) : 5 + ((i * 3 + j) % 22),
          10 + ((i + j * 2) % 7)),
        status: litAt(ctx, "rel_meetings", "status", i + j * 5,
          past ? [/held/, /cancelled/] : [/scheduled/, /held/, /cancelled/]) ?? (past ? "held" : "scheduled"),
      }, S, rid);
    }
    const incidentCount = 1 + (i % 4 === 0 ? 1 : 0);
    for (let j = 0; j < incidentCount; j++) {
      await ins(db, ctx, "disc_incidents", {
        player_id: p.id,
        occurred_on: isoDay(TODAY, -(6 + ((i * 11 + j * 17) % 75))),
        status: litAt(ctx, "disc_incidents", "status", i + j * 7,
          [/reported/, /under_review/, /sanction_proposed/, /closed/, /dismissed/, /resolved/]) ?? "reported",
      }, S, rid);
    }

    // -- Tactics & recruitment ----------------------------------------------
    if (gamePlanIds.length > 0) {
      const roleCount = 1 + (i % 2);
      for (let j = 0; j < roleCount; j++) {
        await ins(db, ctx, "tact_player_roles", {
          game_plan_id: gamePlanIds[(i + j) % gamePlanIds.length],
          player_id: p.id,
          role: TACT_ROLES[(i * 3 + j * 5) % TACT_ROLES.length],
        }, S, rid);
      }
    }

    // -- Academy & pathway ----------------------------------------------------
    // Promoted players share their id across squad_players and
    // academy_players, so the profile's academy sections join on it.
    if (!academyIdentityIds.has(p.id)) {
      await ins(db, ctx, "academy_players", {
        id: p.id,
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dob,
        gender: "male",
        status: litAt(ctx, "academy_players", "status", i,
          [/active/, /graduated/, /inactive/, /withdrawn/, /trial/]) ?? "active",
        joined_at: isoTs(TODAY, -(365 * (10 + (i % 8))), 9 + (i % 4)),
      }, S, rid);
    }
    if (academyTeamIds.length > 0) {
      const primaryTeam = academyTeamIds[i % academyTeamIds.length]!;
      if (!existingTeamPlayers.has(`${primaryTeam}|${p.id}`)) {
        const tp = await ins(db, ctx, "team_players", {
          team_id: primaryTeam,
          player_id: p.id,
          jersey_number: Math.min(99, (squadNumber ?? (i % 28) + 1) + (i % 2) * 10),
          role: i % 9 === 0 ? "captain" : "player",
          joined_at: isoTs(TODAY, -(365 * (8 + (i % 6))), 9),
        }, S, rid);
        if (tp) existingTeamPlayers.add(`${primaryTeam}|${p.id}`);
      }
      if (academyTeamIds.length > 1 && i % 3 === 0) {
        const prevTeam = academyTeamIds[(i + 1) % academyTeamIds.length]!;
        if (!existingTeamPlayers.has(`${prevTeam}|${p.id}`)) {
          const tp = await ins(db, ctx, "team_players", {
            team_id: prevTeam,
            player_id: p.id,
            jersey_number: 1 + ((i * 7) % 30),
            role: "player",
            joined_at: isoTs(TODAY, -(365 * (11 + (i % 4))), 9),
            left_at: isoTs(TODAY, -(365 * (8 + (i % 3))), 9),
          }, S, rid);
          if (tp) existingTeamPlayers.add(`${prevTeam}|${p.id}`);
        }
      }
    }
    const plan = await ins(db, ctx, "development_plans", {
      player_id: p.id,
      coach_id: coachIds[i % Math.max(coachIds.length, 1)] ?? undefined,
      title: `Development plan — ${p.name}`,
      period_start: isoDay(TODAY, -(365 * 3)),
      period_end: isoDay(TODAY, 200 + (i % 160)),
      status: litAt(ctx, "development_plans", "status", i,
        [/active/, /completed/, /draft/, /archived/]) ?? "active",
      created_by: staffIds[i % Math.max(staffIds.length, 1)] ?? undefined,
    }, S, rid);
    if (plan) {
      const planId = idOf(plan);
      for (let j = 0; j < 2; j++) {
        const gstatus = litAt(ctx, "development_goals", "status", i + j * 7,
          [/not_started/, /in_progress/, /achieved/, /partially_achieved/, /abandoned/]) ?? "in_progress";
        const progress =
          gstatus === "achieved" ? 100
            : gstatus === "not_started" ? 0
              : gstatus === "abandoned" ? 15 + ((i + j) % 30)
                : gstatus === "partially_achieved" ? 55 + ((i + j * 3) % 35)
                  : 10 + ((i * 7 + j * 13) % 75);
        await ins(db, ctx, "development_goals", {
          plan_id: planId,
          player_id: p.id,
          category: ["technical", "tactical", "physical", "psychological", "progression"][(i + j) % 5],
          title: ACADEMY_GOALS[(i * 2 + j * 5) % ACADEMY_GOALS.length],
          target_date: isoDay(TODAY, 30 + ((i * 11 + j * 17) % 300)),
          status: gstatus,
          progress,
        }, S, rid);
      }
    }
    for (let j = 0; j < 2; j++) {
      await ins(db, ctx, "assessments", {
        player_id: p.id,
        template_id: templateIds.length > 0
          ? templateIds[(i + j) % templateIds.length]
          : undefined,
        assessor_id: assessorIds[(i + j) % Math.max(assessorIds.length, 1)] ?? undefined,
        assessment_date: isoDay(TODAY, -(40 + ((i * 31 + j * 47) % 260))),
        overall_score: Number(
          (55 + ((i * 13 + j * 29) % 41) + ((i + j) % 10) / 10).toFixed(1),
        ),
        status: litAt(ctx, "assessments", "status", i + j * 5,
          [/draft/, /submitted/, /reviewed/, /archived/]) ?? "submitted",
      }, S, rid);
    }
    // Two consecutive stage transitions per player walking up the
    // pathway; later-index players sit further along it.
    const lastStage = STAGE_PATH.length - 1;
    const stageBase = i % Math.max(lastStage - 2, 1);
    for (let j = 0; j < 2; j++) {
      const k = Math.min(stageBase + j, lastStage - 2);
      const fromStage = STAGE_PATH[k]!;
      const toStage = STAGE_PATH[k + 1]!;
      const tstatus = litAt(ctx, "player_transitions", "status", i + j * 7,
        [/proposed/, /approved/, /completed/, /rejected/, /cancelled/]) ?? "approved";
      const decided = /approved|completed/.test(tstatus);
      await ins(db, ctx, "player_transitions", {
        player_id: p.id,
        pathway_id: pathwayIds.length > 0
          ? pathwayIds[i % pathwayIds.length]
          : undefined,
        from_stage: fromStage,
        to_stage: toStage,
        status: tstatus,
        rationale: `Strong ${["season", "half-season", "training block"][j]} — progressed from ${fromStage} to ${toStage}.`,
        recommended_by: assessorIds[(i + j * 3) % Math.max(assessorIds.length, 1)] ?? undefined,
        approved_by: decided
          ? staffIds[(i + j) % Math.max(staffIds.length, 1)] ?? undefined
          : undefined,
        approved_at: decided
          ? isoTs(TODAY, -(150 - ((i * 13 + j * 29) % 140)), 12)
          : undefined,
        effective_date: decided
          ? isoDay(TODAY, -(30 + ((i * 5 + j * 7) % 200)))
          : isoDay(TODAY, 30 + ((i * 7 + j) % 120)),
      }, S, rid);
    }
    if (sessionIds.length > 0) {
      for (let j = 0; j < 4; j++) {
        const sessionId = sessionIds[(i + j) % sessionIds.length]!;
        if (existingAcademyAttendance.has(`${sessionId}|${p.id}`)) continue;
        const astatus = litAt(ctx, "attendance_records", "status", i + j * 3,
          [/present/, /absent/, /late/, /excused/]) ?? "present";
        const ar = await ins(db, ctx, "attendance_records", {
          session_id: sessionId,
          player_id: p.id,
          status: astatus,
          notes: astatus === "absent" || astatus === "excused"
            ? "Demo absence note"
            : undefined,
          recorded_by: recorderIds[(i + j) % Math.max(recorderIds.length, 1)] ?? undefined,
          recorded_at: isoTs(TODAY, -(3 + j * 4 + (i % 3)), 10 + (j % 4)),
        }, S, rid);
        if (ar) existingAcademyAttendance.add(`${sessionId}|${p.id}`);
      }
    }

    // recruit_targets has UNIQUE(club_id, squad_player_id): one linked
    // target per player, ever.
    if (!recruitLinked.has(p.id)) {
      const rt = await ins(db, ctx, "recruit_targets", {
        squad_player_id: p.id,
        // title is the player name; squad_player_id links back to the
        // squad record for the canonical full_name.
        title: fullName,
        position: RECRUIT_POSITIONS[i % RECRUIT_POSITIONS.length],
        current_club: CLUBS[(i + 1) % CLUBS.length],
        provider_ref: `demo/provider/${i}`,
        status: litAt(ctx, "recruit_targets", "status", i,
          [/discovered/, /monitoring/, /shortlisted/, /rejected/, /signed/, /archived/]) ?? "discovered",
      }, S, rid);
      if (rt) recruitLinked.add(p.id);
    }
  }

}

function rot3<T>(arr: T[], i: number): T {
  return arr[i % arr.length]!;
}

// ---------------------------------------------------------------------------

export async function runScenarios(
  db: Client,
  infos: Map<string, TableInfo>,
  clubId: string,
  runId: string,
): Promise<{ ctx: ScenarioContext; errors: ScenarioError[] }> {
  errors.length = 0;
  const allTables = new Set(infos.keys());
  const ctx: ScenarioContext = {
    clubId,
    runId,
    infos,
    allTables,
    ids: new Map(),
    players: [],
    staff: [],
    fixtures: [],
    departments: new Map(),
    seasonId: "",
    competitionId: "",
    firstTeamSquadId: "",
    reservesSquadId: "",
    stadiumFacilityId: "",
    trainingFacilityId: "",
    supplierIds: [],
    budgetId: "",
    matchweekIds: [],
    academyTeamIds: [],
    academyCoachIds: [],
    academyPlayers: [],
  };

  const steps: [string, (db: Client, ctx: ScenarioContext) => Promise<void>][] = [
    ["structure", seedStructure],
    ["people", seedPeople],
    ["fixtures", seedFixtures],
    ["medical", seedMedical],
    ["contracts", seedContracts],
    ["finance", seedFinance],
    ["recruitment", seedRecruitment],
    ["facilities", seedFacilities],
    ["travel", seedTravel],
    ["hr", seedHr],
    ["academy", seedAcademy],
    ["governance", seedGovernance],
    ["media", seedMedia],
    ["performance", seedPerformance],
    ["intelligence", seedIntelligence],
    ["operations", seedOperations],
    ["player360", seedPlayer360],
  ];

  for (const [name, fn] of steps) {
    try {
      await fn(db, ctx);
    } catch (err) {
      errors.push({
        scenario: name,
        table: "*",
        error: (err instanceof Error ? err.message : String(err)).slice(0, 300),
      });
    }
  }

  return { ctx, errors };
}

export function scenarioErrors(): ScenarioError[] {
  return errors;
}


