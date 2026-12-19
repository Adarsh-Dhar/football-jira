import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { ChangeEventRow } from "../repositories/change-event.repository.ts";
import { ImpactEngineService } from "./impact-engine.service.ts";
import {
  computeOperationalReadiness,
  summarizeMatchweekTasks,
  summarizeReadiness,
  summarizeSignoffs,
} from "./matchday-readiness.logic.ts";
import { MATCHWEEK_SIGNOFF_DEPARTMENTS } from "../../fixture-matchweek-manager/utils/status.utils.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const todayIso = () => new Date().toISOString().slice(0, 10);
const isoTs = (v: unknown) =>
  v instanceof Date ? v.toISOString() : v === null || v === undefined ? null : String(v);
const isoDate = (v: unknown) => isoTs(v)?.slice(0, 10) ?? null;

/**
 * READ-ONLY / PREVIEW-ONLY operations shared by the Rovo agent
 * actions and the Rovo MCP tools. Nothing here confirms a change,
 * approves a plan or signs off a department. Must run inside
 * runWithClubContext(clubId) so RLS applies; clubId is also filtered
 * explicitly.
 */
export class MatchdayOpsReadService {
  constructor(private readonly db: SqlClient) {}

  async listFixtures(clubId: string, limit = 10) {
    const r = await this.db.query(
      `SELECT id, opponent, kickoff_at, venue, home_away, status
         FROM fixt_fixtures
        WHERE club_id = $1 AND status IN ('scheduled','postponed')
          AND kickoff_at >= now() - interval '1 day'
        ORDER BY kickoff_at ASC LIMIT $2`,
      [clubId, Math.min(Math.max(limit, 1), 25)],
    );
    return r.rows;
  }

  private plansForFixture(clubId: string, fixtureId: string) {
    return this.db.query<any>(
      `SELECT p.id, p.title, p.status, p.department_key, p.due_on,
              p.jira_issue_key, p.jira_status
         FROM impact_action_plans p
         JOIN impact_impact_assessments a
           ON a.id = p.assessment_id AND a.club_id = p.club_id
         JOIN impact_change_events c
           ON c.id = a.change_event_id AND c.club_id = a.club_id
        WHERE p.club_id = $1 AND c.source_entity_id = $2
          AND c.source_module = 'fixture-matchweek-manager'`,
      [clubId, fixtureId],
    );
  }

  private async fixtureById(clubId: string, fixtureId: string) {
    const r = await this.db.query(
      `SELECT f.id, f.opponent, f.kickoff_at, f.venue, f.home_away, f.status,
              c.name AS competition_name
         FROM fixt_fixtures f
         LEFT JOIN fixt_competitions c
           ON c.club_id = f.club_id AND c.id = f.competition_id
        WHERE f.club_id = $1 AND f.id = $2`,
      [clubId, fixtureId],
    );
    return r.rows[0] ?? null;
  }

  private async matchweekCovering(clubId: string, kickoffDate: string) {
    const r = await this.db.query(
      `SELECT id, label, starts_on, ends_on, status
         FROM fixt_matchweeks
        WHERE club_id = $1
          AND starts_on <= $2::date
          AND ends_on >= $2::date
        ORDER BY starts_on DESC
        LIMIT 1`,
      [clubId, kickoffDate],
    );
    const row = r.rows[0] as any;
    if (!row) return null;
    return {
      id: row.id as string,
      label: row.label as string,
      startsOn: isoDate(row.starts_on),
      endsOn: isoDate(row.ends_on),
      status: row.status as string,
    };
  }

  private async matchweekTasks(clubId: string, matchweekId: string) {
    const r = await this.db.query<any>(
      `SELECT id, title, department_id, due_at, status
         FROM fixt_matchweek_tasks
        WHERE club_id = $1 AND matchweek_id = $2
        ORDER BY due_at NULLS LAST, created_at`,
      [clubId, matchweekId],
    );
    return r.rows;
  }

  private async matchweekSignoffs(clubId: string, matchweekId: string) {
    const r = await this.db.query<any>(
      `SELECT department, status, notes, decided_at
         FROM fixt_matchweek_signoffs
        WHERE club_id = $1 AND matchweek_id = $2
        ORDER BY department`,
      [clubId, matchweekId],
    );
    return r.rows;
  }

  /**
   * Full fixture operational readiness: the fixture's matchweek
   * tasks, departmental sign-offs and change-driven action plans.
   * This is the same combination Fixture Centre computes in the UI.
   */
  async fixtureReadiness(clubId: string, fixtureId: string) {
    if (!UUID.test(fixtureId)) throw new Error("fixtureId must be a UUID");
    const [fixture, plans] = await Promise.all([
      this.fixtureById(clubId, fixtureId),
      this.plansForFixture(clubId, fixtureId),
    ]);
    if (!fixture) throw new Error(`Fixture ${fixtureId} not found`);

    const kickoffAt = isoTs(fixture.kickoff_at);
    const kickoffDate = kickoffAt?.slice(0, 10) ?? null;
    const matchweek = kickoffDate
      ? await this.matchweekCovering(clubId, kickoffDate)
      : null;

    const [taskRows, signoffRows] = matchweek
      ? await Promise.all([
          this.matchweekTasks(clubId, matchweek.id),
          this.matchweekSignoffs(clubId, matchweek.id),
        ])
      : [[], []];

    const actions = summarizeReadiness(plans.rows, todayIso());
    const tasks = summarizeMatchweekTasks(taskRows);
    const signOffs = summarizeSignoffs(
      signoffRows,
      [...MATCHWEEK_SIGNOFF_DEPARTMENTS],
    );
    const readiness = computeOperationalReadiness({
      hasMatchweek: Boolean(matchweek),
      tasks,
      signOffs,
      actions,
    });

    return {
      fixtureId,
      fixture: {
        id: fixture.id,
        opponent: fixture.opponent,
        kickoffAt,
        venue: fixture.venue ?? null,
        homeAway: fixture.home_away ?? null,
        status: fixture.status,
        competitionName: fixture.competition_name ?? null,
      },
      matchweek,
      asOf: actions.asOf,
      scope: "fixture-operational-readiness",
      signOffsIncluded: true,
      matchweekTasksIncluded: true,
      actionsCleared: actions.actionsCleared,
      outstanding: actions.outstanding,
      overdue: actions.overdue,
      counts: actions.counts,
      blockers: actions.blockers,
      departments: actions.departments,
      matchweekTasks: tasks,
      signOffs,
      readiness,
    };
  }

  async departmentReadiness(clubId: string, fixtureId: string) {
    const r = await this.fixtureReadiness(clubId, fixtureId);
    return {
      fixtureId,
      asOf: r.asOf,
      signOffsIncluded: r.signOffsIncluded,
      departments: r.departments,
      signOffs: r.signOffs,
      matchweekTasks: r.matchweekTasks,
      readiness: r.readiness,
    };
  }

  async changeHistory(clubId: string, fixtureId: string) {
    if (!UUID.test(fixtureId)) throw new Error("fixtureId must be a UUID");
    const r = await this.db.query(
      `SELECT id, title, change_type, details, occurred_at, status,
              jira_coordination_key
         FROM impact_change_events
        WHERE club_id = $1 AND source_entity_id = $2
          AND source_module = 'fixture-matchweek-manager'
        ORDER BY occurred_at DESC NULLS LAST, created_at DESC LIMIT 50`,
      [clubId, fixtureId],
    );
    return r.rows;
  }

  async listActions(
    clubId: string,
    q: { fixtureId?: string; status?: string; overdueOnly?: boolean } = {},
  ) {
    const params: unknown[] = [clubId];
    const where = ["p.club_id = $1"];
    if (q.fixtureId) {
      if (!UUID.test(q.fixtureId)) throw new Error("fixtureId must be a UUID");
      params.push(q.fixtureId);
      where.push(`c.source_entity_id = $${params.length}`);
    }
    if (q.status) {
      params.push(q.status);
      where.push(`p.status = $${params.length}`);
    } else {
      where.push(`p.status IN ('open','in_progress','waiting')`);
    }
    if (q.overdueOnly) where.push(`p.due_on < CURRENT_DATE`);
    const r = await this.db.query(
      `SELECT p.id, p.title, p.status, p.department_key, p.due_on,
              p.jira_issue_key, p.jira_status, c.source_entity_id AS fixture_id
         FROM impact_action_plans p
         JOIN impact_impact_assessments a
           ON a.id = p.assessment_id AND a.club_id = p.club_id
         JOIN impact_change_events c
           ON c.id = a.change_event_id AND c.club_id = a.club_id
        WHERE ${where.join(" AND ")}
        ORDER BY p.due_on ASC NULLS LAST LIMIT 100`,
      params,
    );
    return r.rows;
  }

  /** Which active rules would fire for a proposed change. Never persists. */
  async previewChangeImpact(
    clubId: string,
    input: { fixtureId: string; changeType: string; title?: string },
  ) {
    if (!UUID.test(input.fixtureId)) throw new Error("fixtureId must be a UUID");
    const event = {
      id: "preview", club_id: clubId,
      title: input.title ?? `Proposed ${input.changeType}`,
      source_module: "fixture-matchweek-manager", source_ref: null,
      source_entity_id: input.fixtureId, change_type: input.changeType,
      details: {}, occurred_at: null, status: "detected",
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    } as ChangeEventRow;
    const rules = await new ImpactEngineService(this.db).previewRules(clubId, event);
    return {
      preview: true,
      persisted: false,
      matchedRules: rules.map((r) => ({ id: r.id, name: r.name, actions: r.actions })),
      note: "Preview only. A staff member must confirm the change and approve action plans in MATCHDAY CONTROL.",
    };
  }
}

export async function getMatchdayOpsReadService() {
  return new MatchdayOpsReadService(await getDatabaseClient());
}
