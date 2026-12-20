import { Client } from "pg";

import {
  EXCLUDE_TABLES,
  ensureMarkerTables,
  introspectAll,
  listTenantTables,
  runGenericSeed,
} from "./core.js";
import { runScenarios } from "./scenarios.js";
import { runVerify, type VerifyReport } from "./verify.js";

/**
 * MATCHDAY OS — Demo Club Setup service.
 *
 * Framework-agnostic entry points shared by the CLI (db/demo/cli.ts)
 * and the development-only HTTP router (db/demo/router.ts). All
 * functions connect as the migration/owner role and set
 * app.club_id at session level so FORCE ROW LEVEL SECURITY
 * policies evaluate correctly.
 */

const DATABASE_URL =
  process.env.MIGRATION_DATABASE_URL ??
  process.env.DATABASE_URL ??
  "postgres://matchday_owner:change-me-owner@localhost:5433/matchday";

async function connect(): Promise<Client> {
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  return db;
}

async function withClubClient<T>(
  clubId: string,
  fn: (db: Client) => Promise<T>,
): Promise<T> {
  const db = await connect();
  try {
    // Session-level (is_local=false): every query on this single
    // connection sees the club for RLS evaluation.
    await db.query("SELECT set_config('app.club_id', $1, false)", [clubId]);
    return await fn(db);
  } finally {
    await db.end();
  }
}

export interface SeedOptions {
  rowsPerTable?: number;
  /** Receives human-readable progress lines (scenario/generic pass). */
  onLog?: (line: string) => void;
}

export interface SeedSummary {
  runId: string;
  tablesWithDemoRows: number;
  totalDemoRows: number;
  genericRowsInserted: number;
  genericTablesSeeded: number;
  genericTablesSkipped: number;
  unresolvedRefs: number;
  failedOps: number;
  scenarioErrors: number;
}

const SKIP_TABLES = new Set([
  // Tables the curated scenario layer owns. Generic filler would
  // otherwise add random rows that dilute the deliberate states.
  "squad_players", "squad_squads", "squad_registrations",
  "hr_staff", "dept_departments",
  "fixt_competitions", "fixt_matchweeks", "fixt_fixtures", "fixt_matchday_squads",
  "squad_selections",
  "injury_injuries", "injury_clearances", "injury_appointments", "injury_treatment_plans",
  "injury_rehab_programmes", "injury_exercise_prescriptions", "injury_provider_sessions",
  "injury_return_assessments", "injury_load_restrictions", "injury_return_clearances",
  "injury_sports_psychology", "injury_mental_health_plans",
  "elig_suspensions", "elig_suspension_matches", "elig_player_eligibility",
  "contracts", "registrations",
  "training_sessions", "attendance_records", "training_plans",
  "coach_sessions", "coach_attendance", "coach_plans",
  "tact_formations", "tact_set_pieces", "tact_match_plans",
  "ctr_contracts", "ctr_contract_versions", "ctr_offers", "ctr_signings",
  "ctr_renewals", "ctr_renewal_negotiations", "ctr_contract_exits", "ctr_releases",
  "ctr_free_agent_registrations", "ctr_transfer_listings", "ctr_player_transfers",
  "ctr_transfer_records", "ctr_transfer_approvals", "ctr_loans", "ctr_loan_extensions",
  "ctr_loan_returns", "ctr_work_permits", "ctr_intermediaries", "ctr_representations",
  "ctr_agent_registrations", "ctr_agent_agreements", "ctr_agent_commission_rules",
  "ctr_agent_commissions", "ctr_agent_payments", "ctr_agent_disputes",
  "ctr_agent_performance_reviews", "ctr_appearance_fee_obligations",
  "ctr_appearance_fee_payments", "ctr_image_right_obligations",
  "ctr_image_right_usage_records", "ctr_image_right_revenue", "ctr_sponsor_conflicts",
  "ctr_rights_exclusivity_rules", "ctr_rights_approval_requests",
  "ctr_player_evaluations", "ctr_trial_period_assessments", "ctr_contract_amendments",
  "ctr_clauses", "ctr_bonus_obligations", "ctr_bonuses",
  "ctr_salary_schedule_items", "ctr_release_clause_activations",
  "ctr_mutual_consents", "ctr_compensation_calculations",
  "ctr_transfer_fees", "ctr_transfer_installments", "ctr_solidarity_payments",
  "ctr_development_contributions", "ctr_training_compensation",
  "ctr_clearance_certificates", "ctr_international_clearances",
  "ctr_registration_deadlines", "ctr_loan_fees", "ctr_obligations",
  "ctr_governance_approvals", "ctr_termination_settlements",
  "academy_players", "academy_teams", "academy_seasons", "academy_programmes",
  "academy_player_pathways", "academy_placements", "academy_academy_intake",
  "academy_academy_staff", "academy_parent_consents", "academy_guardians",
  "academy_coaches", "academy_school_partnerships", "academy_fixtures",
  "academy_academy_matchday_operations", "academy_academy_performance_metrics",
  "academy_staff_assignments", "academy_workload_management",
  "academy_school_liaison_records", "academy_events", "academy_health_clearances",
  "academy_academic_records", "academy_scouting_observations",
  "academy_regional_approvals", "academy_referee_allocations",
  "academy_pre_academy_players", "academy_pre_academy_assessments",
  "academy_retention_decisions", "academy_academy_welfare_support",
  "academy_parent_engagement", "academy_facility_bookings",
  "academy_coach_education", "academy_pathway_decisions",
  "academy_performance_test_results", "academy_player_surveys",
  "academy_staff_performance_reviews", "academy_incident_reports",
  "academy_kit_inventory", "academy_travel_logistics",
  "academy_emergency_procedures", "academy_goal_setting", "academy_reunification",
  "academy_competition_eligibility", "academy_national_team_invitations",
  "academy_medical_records", "academy_safeguarding_records",
  "academy_consent_tracking", "academy_compliance_tracking",
  "academy_departure_decisions", "academy_progression_reviews",
  "academy_staff_development_plans", "academy_resource_allocations",
  "academy_academy_budget_lines", "academy_grant_tracking",
  "academy_sponsorship_tracking", "academy_board_reports",
  "academy_academy_governance_records", "academy_academy_policy_documents",
  "academy_academy_external_relationships", "academy_data_management",
  "academy_document_registry", "academy_academy_contingency_plans",
  "academy_academy_audit_findings", "academy_academy_risk_assessments",
  "academy_academy_incident_investigations", "academy_academy_lessons_learned",
  "academy_academy_annual_review", "academy_academy_strategic_plan",
  "academy_academy_capability_assessments", "academy_academy_maturity_assessment",
  "academy_academy_sustainability_review",
  "fin_suppliers", "fin_budgets", "fin_budget_lines", "fin_budget_revisions",
  "fin_purchase_requests", "fin_purchase_request_approvals",
  "fin_purchase_request_revisions", "fin_invoice_codings",
  "fin_commitments", "fin_commitment_documents", "fin_expenditure_records",
  "fin_expense_reports", "fin_expense_items", "fin_expense_reimbursements",
  "fin_payment_schedules", "fin_payment_approvals", "fin_payments",
  "fin_recurring_obligations", "fin_variance_alerts", "fin_reconciliation_records",
  "fin_vat_records", "fin_statutory_filings", "fin_legal_obligations",
  "fin_legal_review_requests", "fin_reporting_periods", "fin_board_reports",
  "fin_management_reports", "fin_forecast_scenarios", "fin_cash_flow_records",
  "fin_bank_reconciliation_items", "fin_bank_accounts", "fin_accounting_periods",
  "fin_cost_centers", "fin_delegations_of_authority",
  "fin_financial_controls", "fin_financial_policies", "fin_control_assessments",
  "fin_audit_findings", "fin_remediation_actions",
  "fin_accruals_and_prepayments", "fin_assets", "fin_asset_maintenance",
  "fin_asset_disposals", "fin_inventory_items", "fin_inventory_counts",
  "fin_supplier_contracts", "fin_supplier_reviews",
  "fin_procurement_policies", "fin_maintenance_budgets",
  "fin_project_budgets", "fin_project_cost_tracking",
  "fin_loan_agreements", "fin_debt_schedules", "fin_interest_accruals",
  "fin_insurance_policies", "fin_insurance_claims",
  "fin_tax_filings", "fin_regulatory_reports",
  "logi_trips", "logi_itineraries", "logi_bookings", "logi_travel_documents",
  "logi_travel_safety_plans", "logi_traveller_manifest", "logi_transfers",
  "logi_equipment_shipments", "logi_disruptions",
  "accom_accommodations", "accom_reservations", "accom_room_allocations",
  "accom_family_travel", "accom_housing_support", "accom_relocation_cases",
  "accom_relocation_tasks", "accom_visa_applications",
  "fac_facilities", "fac_assets", "fac_bookings", "fac_maintenance_schedules",
  "fac_inspections", "fac_repair_requests", "fac_incidents", "fac_contractors",
  "fac_vehicles", "fac_cleaning_schedules",
  "mday_matchday_plans", "mday_checklist_items", "mday_incidents",
  "mday_emergency_procedures",
  "recruit_targets", "recruit_shortlists", "recruit_scouting_assignments",
  "recruit_scouting_reports", "recruit_approvals", "recruit_trials",
  "recruit_medical_requests", "recruit_due_diligence", "recruit_meetings",
  "recruit_reports", "recruit_scout_video_assets", "recruit_scout_video_clips",
  "recruit_scout_video_observations",
  "recruit_scout_evaluation_templates", "recruit_scout_evaluation_attributes",
  "recruit_scout_report_attribute_ratings", "recruit_scout_accounts",
  "hr_contracts", "hr_shifts", "hr_leave_requests", "hr_performance_reviews",
  "hr_training_records", "hr_grievances", "hr_feedback",
  "hr_department_transfers", "hr_disciplinary_cases", "hr_offboarding_tasks",
  "hr_onboarding_tasks", "hr_documents",
  "gov_policies", "gov_roles", "gov_role_assignments", "gov_board_reports",
  "gov_decision_rights", "gov_delegations", "gov_raci_assignments",
  "gov_governance_calendar", "gov_org_changes", "gov_organisation_units",
  "ethics_policies", "ethics_acknowledgements", "ethics_declarations",
  "ethics_training_courses", "ethics_training_completions",
  "ethics_gifts_hospitality", "ethics_integrity_reports",
  "ethics_investigations", "ethics_whistleblowing_reports",
  "ethics_safeguarding_cases", "safeguarding_cases", "safeguarding_actions",
  "safeguarding_reviews",
  "sec_risks", "sec_procedures", "sec_incidents", "sec_inspections",
  "sec_access_passes", "sec_visitors", "sec_security_plans",
  "sop_documents", "sop_document_versions", "sop_procedures", "sop_checklists",
  "sop_acknowledgements", "sop_templates",
  "media_press_conferences", "media_statements", "media_accreditations",
  "media_media_requests", "mktg_campaigns", "mktg_content_items",
  "mktg_calendar_entries", "mktg_interviews", "mktg_approvals",
  "mktg_crisis_cases", "mktg_performance_reports", "mktg_production_requests",
  "ppr_brand_profiles", "ppr_brand_partnerships", "ppr_media_appearances",
  "ppr_statements", "ppr_reputation_incidents", "ppr_sponsor_obligations",
  "ppr_content_calendar", "ppr_asset_library", "ppr_image_rights_consents",
  "ppr_media_training", "ppr_briefings", "ppr_media_requests",
  "comms_announcements", "comms_message_threads", "comms_meetings",
  "comms_action_items", "comms_acknowledgements", "comms_escalations",
  "comms_shared_documents",
  "cevent_events", "cevent_registrations", "cevent_guests",
  "cevent_hospitality_packages", "cevent_partners", "cevent_expenditure",
  "cevent_appearances", "cevent_event_reports",
  "culture_events", "culture_dinner_plans", "culture_rsvps", "culture_birthdays",
  "culture_social_budgets", "culture_transport", "culture_feedback",
  "culture_celebrations", "culture_recognitions", "culture_traditions",
  "culture_dietary_requirements",
  "perf_programmes", "perf_objectives", "perf_fitness_tests",
  "perf_fitness_results", "perf_gps_imports", "perf_match_summaries",
  "perf_metric_observations", "perf_training_loads", "perf_workload_alerts",
  "perf_recovery_activities", "perf_review_meetings", "perf_athlete_mappings",
  "welf_profiles", "welf_check_ins", "welf_support_requests",
  "welf_counselling_appointments", "welf_family_support",
  "welf_workload_concerns", "welf_grievances", "welf_financial_education",
  "welf_language_support", "welf_relocation_assistance", "welf_retirement_transition",
  "welf_career_development",
  "rel_surveys", "rel_survey_responses", "rel_feedback_sessions",
  "rel_meetings", "rel_mentoring", "rel_recognitions", "rel_grievances",
  "rel_concerns_requests", "rel_contract_discussions",
  "rel_development_objectives", "rel_exit_interviews", "rel_leadership_group",
  "rel_agent_communications",
  "nutr_menus", "nutr_meal_plans", "nutr_dietary_requirements",
  "nutr_catering_orders", "nutr_matchday_catering", "nutr_stock_items",
  "nutr_supplement_approvals", "nutr_feedback",
  "kit_items", "kit_stock_levels", "kit_orders", "kit_issues", "kit_repairs",
  "kit_laundry_batches", "kit_matchday_kit_plans", "kit_readiness_checklists",
  "aiops_agents", "aiops_queries", "aiops_briefings", "aiops_suggestions",
  "autom_automation_rules", "autom_proposed_actions", "autom_workflow_runs",
  "shared_approvals", "shared_approval_steps", "shared_approval_decisions",
  "shared_approval_policies", "shared_tasks", "shared_calendar_events",
  "shared_documents", "shared_notifications", "notifications", "documents",
  "document_verifications", "event_participants", "integration_sync_records",
  "player_availability",
  "development_plans", "development_goals", "development_reviews",
  "assessments", "attendance_records", "coach_qualifications",
  "coach_team_assignments", "coach_training_programmes", "coach_training_groups",
  "coach_drills", "coach_development_objectives", "coach_coach_assignments",
  "pathways", "player_placements", "player_transitions", "scholarships",
  "trials", "trial_feedback",
  "cmd_widgets", "cmd_kpis", "cmd_briefings", "cmd_calendar_events",
  "cmd_notifications", "cmd_reports", "cmd_reference_data",
  "disc_incidents", "disc_sanctions", "disc_appeals", "disc_categories",
  "disc_policies", "disc_exemptions", "disc_fine_fund_entries", "disc_reports",
  "disc_sanction_notifications",
  "elig_reports", "elig_internal_restrictions", "elig_appeals",
  "comp_match_documents", "comp_disciplinary_notices", "comp_admin_reports",
  "comp_deadlines", "comp_correspondence", "comp_appeal_deadlines",
  "comp_competition_rules",
  "fixt_matchweek_signoffs", "fixt_kickoff_changes",
  "season_objectives", "season_initiatives", "season_calendar_entries",
  "season_squad_plans", "season_reviews",
  "impact_rules", "impact_workflow_templates", "impact_change_events",
  "impact_impact_assessments", "impact_affected_modules", "impact_action_plans",
  "impact_workflow_runs",
  "dep_dependencies", "dep_dependency_rules", "dep_event_types", "dep_occurrences",
  "dept_cross_department_requests", "dept_objectives", "dept_responsibilities",
]);

export async function seedClub(
  clubId: string,
  opts: SeedOptions = {},
): Promise<SeedSummary> {
  const rowsPerTable = opts.rowsPerTable;
  const log = opts.onLog ?? (() => undefined);

  const db = await connect();
  try {
    await db.query("SELECT set_config('app.club_id', $1, false)", [clubId]);
    await ensureMarkerTables(db);

    const run = await db.query<{ id: string }>(
      `INSERT INTO demo_seed_runs (club_id, mode) VALUES ($1, 'full') RETURNING id::text AS id`,
      [clubId],
    );
    const runId = run.rows[0]!.id;
    log(`[demo] seed run ${runId} for club ${clubId}`);

    // Single transaction: scenario inserts use SAVEPOINTs, which require
    // an enclosing transaction block.
    await db.query("BEGIN");
    try {
      const tables = (await listTenantTables(db)).filter(
        (t) => !t.startsWith("demo_seed_") && !EXCLUDE_TABLES.has(t),
      );
      const infos = await introspectAll(db, tables);

      // Scenario layer first: it creates the anchor rows (club, squads,
      // staff, players, fixtures, departments) that the generic filler
      // resolves its *_id references against.
      const scenDone = await db.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM demo_seed_records
          WHERE club_id=$1 AND table_name='squad_players'`,
        [clubId],
      );
      let scenarioErrors = 0;
      if (Number(scenDone.rows[0]?.n ?? 0) === 0) {
        const { errors } = await runScenarios(db, infos, clubId, runId);
        scenarioErrors = errors.length;
        if (errors.length) {
          log(`[demo] scenario errors: ${errors.length}`);
          for (const e of errors.slice(0, 25)) {
            log(`  [${e.scenario}] ${e.table}: ${e.error.slice(0, 160)}`);
          }
        } else {
          log("[demo] scenario pass: complete");
        }
      } else {
        log("[demo] scenario pass: already seeded, skipped");
      }

      const report = await runGenericSeed(db, infos, {
        clubId,
        runId,
        rowsPerTable,
        skipTables: SKIP_TABLES,
      });
      log(
        `[demo] generic pass: ${report.rowsInserted} rows, ` +
          `${report.tablesSeeded} tables seeded, ${report.tablesSkipped} skipped, ` +
          `${report.unresolvedRefs.length} unresolved refs, ${report.failedOps.length} failures`,
      );
      for (const f of report.failedOps.slice(0, 15)) {
        log(`  [generic] ${f.table}: ${f.error.slice(0, 140)}`);
      }
      for (const u of report.unresolvedRefs.slice(0, 15)) {
        log(`  [generic] unresolved ref: ${u.table}.${u.column}`);
      }

      const stats = await db.query<{ tables: string; rows: string }>(
        `SELECT count(DISTINCT table_name)::text AS tables,
                count(*)::text AS rows
           FROM demo_seed_records WHERE club_id=$1`,
        [clubId],
      );
      await db.query(
        `UPDATE demo_seed_runs SET report=$2 WHERE id=$1`,
        [
          runId,
          JSON.stringify({
            tables: Number(stats.rows[0]?.tables ?? 0),
            rows: Number(stats.rows[0]?.rows ?? 0),
            generic: {
              rowsInserted: report.rowsInserted,
              tablesSeeded: report.tablesSeeded,
              tablesSkipped: report.tablesSkipped,
              unresolvedRefs: report.unresolvedRefs.length,
              failedOps: report.failedOps.length,
            },
          }),
        ],
      );
      await db.query("COMMIT");
      log(`[demo] seed complete: run ${runId}`);

      return {
        runId,
        tablesWithDemoRows: Number(stats.rows[0]?.tables ?? 0),
        totalDemoRows: Number(stats.rows[0]?.rows ?? 0),
        genericRowsInserted: report.rowsInserted,
        genericTablesSeeded: report.tablesSeeded,
        genericTablesSkipped: report.tablesSkipped,
        unresolvedRefs: report.unresolvedRefs.length,
        failedOps: report.failedOps.length,
        scenarioErrors,
      };
    } catch (err) {
      await db.query("ROLLBACK").catch(() => undefined);
      await db.query(
        `UPDATE demo_seed_runs SET report=$2 WHERE id=$1`,
        [runId, JSON.stringify({ status: "failed", error: String(err).slice(0, 500) })],
      );
      throw err;
    }
  } finally {
    await db.end();
  }
}

export async function getVerifyReport(clubId: string): Promise<VerifyReport> {
  return withClubClient(clubId, (db) => runVerify(db, clubId));
}

export interface ResetSummary {
  deletedRows: number;
  tablesAffected: number;
  markersDeleted: number;
  runsDeleted: number;
  /** Tables still holding demo rows after the retry passes (FK-blocked). */
  blockedTables: string[];
}

export async function resetDemoData(clubId: string): Promise<ResetSummary> {
  return withClubClient(clubId, async (db) => {
    await ensureMarkerTables(db);
    const { rows } = await db.query<{ table_name: string; n: string }>(
      `SELECT table_name, count(*)::text AS n
         FROM demo_seed_records WHERE club_id=$1 GROUP BY table_name`,
      [clubId],
    );
    const hasId = new Map<string, boolean>();
    for (const r of rows) {
      if (!hasId.has(r.table_name)) {
        const c = await db.query(
          `SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name=$1 AND column_name='id'`,
          [r.table_name],
        );
        hasId.set(r.table_name, (c.rowCount ?? 0) > 0);
      }
    }

    // Deletes must happen children-before-parents; FK violations are
    // retried on later passes until convergence.
    let deleted = 0;
    const pending = rows.filter((r) => hasId.get(r.table_name));
    for (let pass = 0; pass < 12 && pending.length > 0; pass++) {
      const still: typeof pending = [];
      for (const r of pending) {
        try {
          const res = await db.query(
            `DELETE FROM ${r.table_name} t
               USING demo_seed_records m
              WHERE m.table_name=$2 AND m.club_id=$1
                AND m.pk->>'id' = t.id::text`,
            [clubId, r.table_name],
          );
          deleted += res.rowCount ?? 0;
        } catch {
          still.push(r);
        }
      }
      if (still.length === pending.length) break; // no progress
      pending.length = 0;
      pending.push(...still);
    }
    const blockedTables = pending.map((p) => p.table_name);
    if (blockedTables.length > 0) {
      console.warn(
        `[demo] reset incomplete: ${blockedTables.length} tables still have demo rows ` +
          `(FK-blocked): ${blockedTables.join(", ")}`,
      );
    }
    const rec = await db.query(
      `DELETE FROM demo_seed_records WHERE club_id=$1`,
      [clubId],
    );
    const runs = await db.query(
      `DELETE FROM demo_seed_runs WHERE club_id=$1`,
      [clubId],
    );
    return {
      deletedRows: deleted,
      tablesAffected: rows.length,
      markersDeleted: rec.rowCount ?? 0,
      runsDeleted: runs.rowCount ?? 0,
      blockedTables,
    };
  });
}
