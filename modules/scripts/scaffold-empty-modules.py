#!/usr/bin/env python3
"""Scaffold generator for the 28 empty MATCHDAY OS modules.

Follows the recruitment-scouting-talent-identification pattern:
  routes -> middleware (auth, permission, validation, audit) -> controllers (501 stubs)
  + zod schemas, permissions, SQL migrations (incl. audit_logs + event_outbox), docs.

Usage: python3 scaffold.py <features_dir> [--template <module>]
Re-running overwrites generated files in the 28 target modules only.
"""
import os, re, shutil, sys

# field types: s text, d date, u uuid, n int, b bool, t timestamptz, m numeric, j jsonb, h time
# "!" suffix = required. R(route, guide, fields, statuses, restricted, approve)
class R:
    def __init__(s, route, guide, fields, statuses="", restricted=False, approve=False):
        s.route, s.guide, s.restricted, s.approve = route, guide, restricted, approve
        s.statuses = [x for x in statuses.split(",") if x]
        s.fields = []
        for f in fields.split(","):
            f = f.strip()
            if ":" in f: n, t = f.split(":")
            elif f.endswith("!"): n, t = f[:-1], "s!"
            else: n, t = f, "s"
            req = t.endswith("!")
            s.fields.append((n, t.rstrip("!"), req))

class M:
    def __init__(s, folder, prefix, section, resources, notes=""):
        s.folder, s.prefix, s.section, s.res, s.notes = folder, prefix, section, resources, notes

MODULES = [
M("club-command-centre", "cmd", "Navigation 01 - Management", [
  R("briefings", "Manager's Briefing; Executive briefings", "title!,briefing_date:d!,summary,audience_role", "draft,published,archived"),
  R("calendar-events", "Calendar & Notifications", "title!,starts_at:t!,ends_at:t,module_ref,location", "scheduled,cancelled,completed"),
  R("notifications", "Calendar & Notifications", "title!,body,recipient_id:u,severity", "unread,read,dismissed"),
  R("kpis", "Club Command Centre", "name!,metric_key!,target_value:m,current_value:m,period", "active,archived"),
  R("widgets", "Club Command Centre", "title!,widget_type!,config:j,owner_id:u", "active,disabled"),
  R("reports", "Reports & Analytics", "title!,report_type!,period_start:d,period_end:d,parameters:j", "requested,generated,failed"),
]),
M("change-impact-engine", "impact", "Section 3 - Shared workflows; Navigation 07 - Intelligence", [
  R("change-events", "Event detection (e.g. player injured, match postponed)", "title!,source_module!,source_ref,change_type!,occurred_at:t", "detected,analysed,actioned,closed"),
  R("impact-assessments", "Change impact assessment", "change_event_id:u!,summary,severity", "draft,complete"),
  R("affected-modules", "Departments and modules affected", "assessment_id:u!,module_key!,impact_description,required_action", "pending,acknowledged,resolved"),
  R("action-plans", "Coordinated follow-up work", "assessment_id:u!,title!,owner_id:u,due_on:d", "open,in_progress,done,cancelled"),
  R("rules", "Event-to-impact rules", "name!,trigger_event!,condition:j,actions:j", "active,disabled", approve=True),
  R("workflow-templates", "New Player Onboarding and other shared workflows", "name!,trigger_event,steps:j", "draft,active,retired"),
  R("workflow-runs", "Workflow execution tracking", "template_id:u!,subject_ref,started_at:t", "running,completed,failed,cancelled"),
]),
M("club-ethics-conduct-compliance", "ethics", "Section 7 - Club Ethics, Conduct & Compliance", [
  R("policies", "Code of conduct; Player/Staff ethics; Anti-discrimination; Betting; Confidentiality", "title!,policy_type!,version!,effective_from:d", "draft,active,retired", approve=True),
  R("acknowledgements", "Policy acknowledgement", "policy_id:u!,person_id:u!,acknowledged_at:t"),
  R("declarations", "Conflicts of interest", "declarant_id:u!,declaration_type!,description", "submitted,under_review,cleared,escalated", restricted=True),
  R("gifts-hospitality", "Gifts and hospitality", "giver!,recipient_id:u!,value_estimate:m,description", "disclosed,approved,rejected", approve=True),
  R("whistleblowing-reports", "Whistleblowing - protected channel", "category!,summary,received_at:t", "received,triaged,investigating,closed", restricted=True),
  R("investigations", "Investigations - restricted case management", "title!,case_ref!,lead_id:u", "open,in_progress,closed", restricted=True),
  R("safeguarding-cases", "Safeguarding; Anti-harassment", "case_ref!,summary,reported_on:d", "reported,triaged,open,closed", restricted=True),
  R("integrity-reports", "Match integrity; Anti-bribery; Anti-doping workflow", "title!,integrity_type!,summary,reported_on:d", "reported,reviewing,escalated,closed", restricted=True),
  R("training-courses", "Ethics training; Anti-doping education", "title!,audience,due_on:d", "draft,active,retired"),
  R("training-completions", "Mandatory education completion", "course_id:u!,person_id:u!,completed_on:d"),
  R("audits", "Compliance audits", "title!,scope,due_on:d", "planned,in_progress,complete"),
  R("audit-actions", "Outstanding audit actions", "audit_id:u!,title!,owner_id:u,due_on:d", "open,in_progress,done"),
], notes="Whistleblowing, safeguarding, investigations and integrity cases are restricted and must have independent reporting routes. The manager must NOT automatically hold these permissions."),
M("club-events-hospitality-community-engagement", "cevent", "Section 17 - Club Events, Hospitality & Community Engagement", [
  R("events", "Sponsor, charity, season-launch, press and award events", "title!,event_type!,starts_at:t!,venue,description", "planned,confirmed,completed,cancelled"),
  R("registrations", "Event registrations", "event_id:u!,attendee_name!,attendee_type", "registered,attended,cancelled"),
  R("guests", "Guest management", "event_id:u!,guest_name!,organisation,invited_by", "invited,confirmed,declined,attended"),
  R("appearances", "Player school visits; Community appearances", "event_id:u,player_id:u!,commitment_type!,starts_at:t", "requested,confirmed,declined,completed", approve=True),
  R("hospitality-packages", "Corporate hospitality", "name!,description,capacity:n,price:m", "draft,on_sale,closed"),
  R("partners", "Partner functions", "name!,partner_type,contact_name,contact_email", "active,inactive"),
  R("expenditure", "Event expenditure", "event_id:u!,description!,amount:m!,currency"),
  R("event-reports", "Event reporting", "event_id:u!,title!,summary", "draft,final"),
]),
M("club-knowledge-standard-operating-procedures", "sop", "Section 24 - Club Knowledge & SOPs", [
  R("documents", "Club/Coaching/Player/Staff handbooks; Department manuals", "title!,doc_type!,owner_id:u,summary", "draft,in_review,published,retired", approve=True),
  R("document-versions", "Document version history", "document_id:u!,version_label!,content_ref,change_note"),
  R("procedures", "Matchday, emergency, travel and kit procedures", "title!,category!,owner_id:u,content_ref", "draft,active,retired", approve=True),
  R("checklists", "Approved operating checklists", "title!,context,items:j", "draft,active,retired"),
  R("templates", "Training templates", "title!,template_type!,content_ref", "draft,active,retired"),
  R("acknowledgements", "Policy acknowledgement", "document_id:u!,person_id:u!,acknowledged_at:t"),
]),
M("club-structure-hierarchy-governance", "gov", "Section 8 - Club Structure, Hierarchy & Governance", [
  R("organisation-units", "Organisation chart; Department hierarchy", "name!,unit_type!,parent_id:u", "active,archived"),
  R("roles", "Role definitions", "title!,unit_id:u,responsibilities", "active,retired"),
  R("role-assignments", "Staff directory / role holders", "role_id:u!,person_id:u!,starts_on:d,ends_on:d", "active,ended"),
  R("raci-assignments", "Responsibility matrix (RACI)", "subject!,role_id:u!,raci_type!"),
  R("decision-rights", "Decision rights; Approval hierarchy", "decision_type!,role_id:u!,approval_level:n,limit_amount:m"),
  R("delegations", "Authorised delegation", "delegator_id:u!,delegate_id:u!,scope!,starts_on:d,ends_on:d", "active,expired,revoked", approve=True),
  R("policies", "Policy management", "title!,version,owner_id:u,review_on:d", "draft,active,retired", approve=True),
  R("governance-calendar", "Governance calendar", "title!,due_on:d!,owner_id:u", "upcoming,done,overdue"),
  R("board-reports", "Board reporting", "title!,period_start:d,period_end:d,content_ref", "draft,final"),
  R("org-changes", "Governance history", "change_type!,description,effective_on:d"),
]),
M("coaching-training-management", "coach", "Navigation 02 - Football (Coaching & Training)", [
  R("sessions", "Training sessions; Training cancelled", "title!,session_date:d!,start_time:h,location,focus", "planned,completed,cancelled"),
  R("session-plans", "Session preparation", "session_id:u!,objectives,drills:j", "draft,approved", approve=True),
  R("drills", "Drill library", "name!,category,description", "active,retired"),
  R("attendance", "Training attendance", "session_id:u!,player_id:u!,note", "expected,present,absent,late,excused"),
  R("training-groups", "Training groups", "name!,coach_id:u,description", "active,archived"),
  R("coach-assignments", "Coaching assignments", "session_id:u!,coach_id:u!,role", "assigned,confirmed,declined"),
  R("development-objectives", "Individual development", "player_id:u!,objective!,review_on:d", "active,achieved,dropped"),
  R("training-programmes", "Training programme planning", "title!,start_on:d!,end_on:d!,matchweek_ref", "draft,active,completed"),
]),
M("department-management", "dept", "Navigation 05 - People & Culture (Departments & Staff)", [
  R("departments", "Departments", "name!,code!,head_id:u,parent_id:u", "active,archived"),
  R("members", "Department membership", "department_id:u!,person_id:u!,role_title", "active,ended"),
  R("responsibilities", "Department responsibilities", "department_id:u!,title!,description"),
  R("objectives", "Department objectives", "department_id:u!,title!,due_on:d", "open,in_progress,achieved,dropped"),
  R("cross-department-requests", "Cross-department handovers", "from_department_id:u!,to_department_id:u!,title!,due_on:d", "open,accepted,completed,declined"),
]),
M("facilities-infrastructure-maintenance", "fac", "Section 15 - Facilities, Infrastructure & Maintenance", [
  R("facilities", "Training ground, pitches, gym, dressing rooms, medical, catering", "name!,facility_type!,location", "operational,limited,closed"),
  R("bookings", "Facility booking", "facility_id:u!,title!,starts_at:t!,ends_at:t!", "requested,confirmed,cancelled", approve=True),
  R("repair-requests", "Repair requests", "facility_id:u,title!,description,priority", "open,assigned,in_progress,resolved"),
  R("maintenance-schedules", "Pitch/gym/facility maintenance", "facility_id:u!,task!,next_due_on:d", "scheduled,done,overdue"),
  R("inspections", "Safety inspections", "facility_id:u!,inspection_type!,inspected_on:d,result", "scheduled,passed,failed"),
  R("assets", "Asset inventory; Equipment storage", "name!,asset_tag,category,location", "in_service,repair,retired"),
  R("contractors", "Contractor coordination", "name!,trade,contact_name,contact_email", "active,inactive"),
  R("incidents", "Facility incident reporting", "facility_id:u,title!,description,occurred_at:t", "reported,investigating,closed"),
  R("cleaning-schedules", "Cleaning schedules", "facility_id:u!,task!,scheduled_for:d", "scheduled,done"),
  R("vehicles", "Vehicle management", "registration!,vehicle_type!,next_service_on:d", "available,in_use,maintenance"),
]),
M("finance-budgets-club-expenditure", "fin", "Section 14 - Finance, Budgets & Club Expenditure", [
  R("budgets", "Department budgets; Budget planning", "department_id:u,name!,fiscal_year!,amount:m!,currency", "draft,approved,closed", approve=True),
  R("budget-lines", "Travel, dinner, kit and catering budgets", "budget_id:u!,category!,planned_amount:m!"),
  R("expenditures", "Matchweek and event expenditure", "category!,amount:m!,incurred_on:d,matchweek_ref,budget_id:u"),
  R("purchase-requests", "Purchase requests and approvals", "title!,amount:m!,requester_id:u,budget_id:u", "submitted,approved,rejected,ordered", approve=True),
  R("suppliers", "Supplier management", "name!,category,contact_name,contact_email", "active,inactive"),
  R("invoices", "Invoice coordination", "supplier_id:u,invoice_ref!,amount:m!,due_on:d", "received,approved,paid,disputed", approve=True),
  R("expense-reports", "Expense reports", "submitter_id:u!,title!,total:m", "draft,submitted,approved,reimbursed", approve=True),
  R("fine-fund-ledger", "Fine fund accounting", "entry_type!,amount:m!,description,fine_ref", restricted=True),
  R("financial-reports", "Budget utilisation; Financial reporting", "title!,period_start:d,period_end:d,parameters:j", "requested,generated"),
], notes="Accounting and payroll remain in the finance system. This module coordinates budgets, approvals and reporting only. No endpoint deducts wages."),
M("fixture-matchweek-manager", "fixt", "Navigation 02 - Football (Fixtures & Matchweeks)", [
  R("competitions", "Competition calendars", "name!,season!,competition_type", "active,completed"),
  R("fixtures", "Fixtures; Match postponed", "competition_id:u,opponent!,kickoff_at:t!,venue,home_away", "scheduled,postponed,played,cancelled"),
  R("matchweeks", "Matchweek planning", "label!,starts_on:d!,ends_on:d!", "planning,active,completed"),
  R("matchweek-tasks", "Matchweek task coordination", "matchweek_id:u!,title!,department_id:u,due_at:t", "open,done,blocked"),
  R("kickoff-changes", "Match kickoff changes", "fixture_id:u!,previous_kickoff:t,new_kickoff:t!,reason", "proposed,confirmed"),
  R("matchday-squads", "Squad selection", "fixture_id:u!,player_id:u!,role", "selected,bench,excluded", restricted=True, approve=True),
  R("match-reports", "Match summaries", "fixture_id:u!,summary,score", "draft,final"),
]),
M("injury-management-rehabilitation", "injury", "Section 1 - Injury Management & Rehabilitation", [
  R("injuries", "Injury registry; Injury reporting; Re-injury tracking", "player_id:u!,occurred_on:d!,location,classification_ref", "reported,assessing,rehabilitating,modified_training,recovered", restricted=True),
  R("assessments", "Initial assessment coordination", "injury_id:u!,scheduled_at:t!,clinician_id:u", "scheduled,completed,cancelled", restricted=True),
  R("treatment-plans", "Treatment planning (link to medical platform)", "injury_id:u!,plan_ref,owner_id:u", "draft,active,completed", restricted=True),
  R("rehab-plans", "Rehabilitation plans", "injury_id:u!,title!,owner_id:u", "draft,active,completed", restricted=True),
  R("rehab-sessions", "Rehab schedules and attendance", "rehab_plan_id:u!,scheduled_at:t!", "scheduled,attended,missed", restricted=True),
  R("milestones", "Recovery milestones", "injury_id:u!,title!,target_on:d", "pending,achieved", restricted=True),
  R("training-restrictions", "Training restrictions", "player_id:u!,injury_id:u,permitted_activity!,effective_from:d,effective_to:d", "active,lifted"),
  R("availability", "Injury status / authorised availability", "player_id:u!,availability_status!,effective_from:d,expected_return_on:d", "current,superseded"),
  R("return-to-training", "Return-to-training stages", "injury_id:u!,stage!,planned_on:d", "planned,in_progress,completed"),
  R("clearances", "Return-to-match medical clearance", "injury_id:u!,player_id:u!,cleared_on:d", "pending,cleared,withheld", restricted=True, approve=True),
  R("staff-assignments", "Medical staff assignments", "injury_id:u!,staff_id:u!,responsibility", "assigned,ended", restricted=True),
  R("reports", "Departmental injury reports", "title!,period_start:d,period_end:d,parameters:j", "requested,generated"),
], notes="Clinical diagnoses, confidential notes and treatment records live in the secured medical platform. This module stores references and workflow state only; only availability and training restrictions are visible to non-medical staff."),
M("kit-equipment-management", "kit", "Navigation 04 - Club Operations (Kit & Equipment)", [
  R("items", "Kit and equipment catalogue", "name!,category!,sku,size", "in_stock,issued,repair,retired"),
  R("stock-levels", "Equipment storage; Inventory", "item_id:u!,location,quantity:n!"),
  R("issues", "Kit issue and return", "item_id:u!,issued_to_id:u!,issued_on:d", "issued,returned,lost"),
  R("matchday-kit-plans", "Matchday kit; Kickoff changes", "fixture_id:u!,kit_type!,notes", "draft,confirmed,packed"),
  R("readiness-checklists", "Equipment readiness", "fixture_id:u,title!,items:j", "open,complete"),
  R("laundry-batches", "Laundry", "label!,received_on:d", "received,washing,ready"),
  R("repairs", "Equipment repairs", "item_id:u!,issue!", "open,in_progress,done"),
  R("orders", "Kit orders and procurement", "supplier!,description!,ordered_on:d", "requested,ordered,delivered", approve=True),
]),
M("match-officials-competition-administration", "comp", "Section 19 - Match Officials & Competition Administration", [
  R("competition-registrations", "Competition registration", "competition!,season!,deadline_on:d", "pending,submitted,accepted,rejected"),
  R("match-officials", "Match official information", "fixture_id:u!,official_name!,role!"),
  R("correspondence", "Official correspondence", "subject!,direction,sent_on:d,content_ref"),
  R("match-documents", "Match documentation", "fixture_id:u,doc_type!,file_ref", "draft,submitted"),
  R("competition-rules", "Competition rule library (versioned, configurable)", "competition!,rule_key!,version!,rule_data:j", "draft,active,superseded", approve=True),
  R("disciplinary-notices", "Disciplinary notices", "player_id:u!,notice_ref!,issued_on:d", "received,acknowledged,appealed,closed", restricted=True),
  R("appeal-deadlines", "Appeal deadlines", "notice_id:u!,due_on:d!", "open,submitted,expired", restricted=True),
  R("eligibility-checks", "Player eligibility checks", "fixture_id:u!,player_id:u!,result", "pending,eligible,ineligible"),
  R("deadlines", "Competition deadline calendar", "title!,due_on:d!", "upcoming,done,missed"),
  R("admin-reports", "Match administration reporting", "title!,period_start:d,period_end:d", "requested,generated"),
], notes="Rules must be configurable and versioned per competition. Never hard-code one universal suspension calculation."),
M("medical-performance-coordination", "medp", "Navigation 04 - Club Operations (Medical Operations)", [
  R("appointments", "Medical appointment scheduling (no clinical content)", "player_id:u!,appointment_type!,scheduled_at:t!,clinician_id:u", "scheduled,completed,cancelled,no_show", restricted=True),
  R("staff-rosters", "Medical staff rota", "staff_id:u!,shift_date:d!,role"),
  R("availability-feed", "Authorised availability received from medical system", "player_id:u!,availability_status!,source_ref,received_at:t", "received,applied,rejected"),
  R("clearance-requests", "Medical assessment for signings / returns", "subject_id:u!,request_type!,requested_on:d", "requested,scheduled,completed,cancelled", restricted=True, approve=True),
  R("screening-schedules", "Pre-season screening and fitness-test coordination", "title!,scheduled_on:d!,audience", "planned,completed,cancelled"),
  R("matchday-cover", "Matchday medical cover", "fixture_id:u!,staff_id:u,coverage_type!", "requested,confirmed"),
  R("treatment-rooms", "Medical facility bookings", "room!,starts_at:t!,ends_at:t!", "booked,released"),
  R("supplies", "Medical supplies inventory", "item!,quantity:n,reorder_level:n"),
  R("system-links", "Links to the external medical platform", "external_system!,external_ref!,player_id:u", "active,revoked", restricted=True),
  R("coordination-tasks", "Cross-department medical tasks", "title!,department_id:u,due_on:d", "open,done"),
], notes="No diagnoses or clinical notes are stored here. All clinical data stays in the secured medical platform."),
M("nutrition-catering-management", "nutr", "Navigation 04 - Club Operations (Nutrition & Catering)", [
  R("menus", "Menus", "name!,meal_type,items:j", "draft,approved,retired", approve=True),
  R("meal-plans", "Meal plans", "title!,plan_date:d!,meal_type!,audience", "draft,confirmed,served"),
  R("dietary-requirements", "Dietary and allergy requirements (restricted)", "person_id:u!,requirement_type!,notes", restricted=True),
  R("catering-orders", "Catering orders", "supplier_id:u,event_ref,order_date:d", "requested,confirmed,delivered"),
  R("matchday-catering", "Matchday and travel catering", "fixture_id:u!,meal_type!,serving_time:h", "planned,confirmed,served"),
  R("stock-items", "Catering stock", "name!,quantity:n,unit"),
  R("supplement-approvals", "Approved supplement workflow (anti-doping aware)", "player_id:u!,product!,reason", "requested,approved,rejected", restricted=True, approve=True),
  R("feedback", "Meal feedback", "meal_plan_id:u,rating:n,comments"),
]),
M("player-discipline-fines-behaviour-management", "disc", "Section 3 - Player Discipline, Fines & Behaviour Management", [
  R("policies", "Fine policy; approved club disciplinary policies", "title!,version!,effective_from:d", "draft,active,retired", restricted=True, approve=True),
  R("categories", "Fine categories (attendance, conduct, media, equipment)", "name!,category_group!,policy_id:u,default_amount:m", "active,retired", restricted=True),
  R("incidents", "Incident records (late, absence, conduct breaches)", "player_id:u!,category_id:u!,occurred_on:d!,description", "reported,under_review,sanction_proposed,closed", restricted=True),
  R("sanctions", "Fine records, calculation and approval", "incident_id:u!,sanction_type!,proposed_amount:m,currency", "proposed,approved,notified,paid,disputed,waived", restricted=True, approve=True),
  R("sanction-notifications", "Notify the affected player", "sanction_id:u!,sent_at:t,channel", restricted=True),
  R("appeals", "Appeal process", "sanction_id:u!,grounds!", "submitted,under_review,upheld,overturned", restricted=True, approve=True),
  R("exemptions", "Fine exemptions", "player_id:u,sanction_id:u,reason!", "requested,approved,rejected", restricted=True, approve=True),
  R("fine-fund-entries", "Fine fund destination and use", "entry_type!,amount:m!,purpose", restricted=True),
  R("reports", "Restricted disciplinary reports", "title!,period_start:d,period_end:d", "requested,generated", restricted=True),
], notes="Fines must follow contracts, employment rules, collective agreements and a fair review. Nothing here auto-deducts wages and no endpoint touches payroll."),
M("player-performance-sports-science", "perf", "Section 13 - Player Performance & Sports Science", [
  R("gps-imports", "GPS data integration", "source!,session_ref,imported_at:t", "pending,processed,failed"),
  R("training-loads", "Training load reporting", "player_id:u!,load_date:d!,load_value:m,load_unit,source_ref"),
  R("workload-alerts", "Fatigue and workload alerts", "player_id:u!,alert_type!,raised_at:t", "open,acknowledged,resolved"),
  R("fitness-tests", "Fitness testing coordination", "test_name!,scheduled_on:d", "planned,completed,cancelled"),
  R("fitness-results", "Fitness test results", "test_id:u!,player_id:u!,result_value:m"),
  R("programmes", "Strength and conditioning programmes", "player_id:u,title!,start_on:d", "draft,active,completed"),
  R("objectives", "Individual performance objectives", "player_id:u!,title!,review_on:d", "active,achieved,dropped"),
  R("review-meetings", "Performance review meetings", "player_id:u,meeting_on:d!,summary", "scheduled,held"),
  R("recovery-activities", "Recovery activities", "player_id:u!,activity!,scheduled_at:t", "scheduled,done,skipped"),
  R("match-summaries", "Match performance summaries", "fixture_id:u!,player_id:u!,summary_ref"),
], notes="Sensor analysis and specialist calculations stay in dedicated sports science systems; this module stores references and summaries."),
M("player-pr-personal-branding-reputation", "ppr", "Section 5 - Player PR, Personal Branding & Reputation", [
  R("brand-profiles", "Individual player brand profiles", "player_id:u!,positioning,strategy_ref", "draft,active"),
  R("media-requests", "Interview calendar; Interview approval workflows", "outlet!,request_type!,requested_for:t,player_id:u", "received,approved,declined,scheduled,completed", approve=True),
  R("media-appearances", "TV, podcast, press conference scheduling", "player_id:u!,title!,starts_at:t", "scheduled,attended,missed,cancelled"),
  R("briefings", "Interview briefing documents", "appearance_id:u!,content_ref"),
  R("media-training", "Media training sessions", "player_id:u,session_on:d!,trainer"),
  R("content-calendar", "Social media content planning and approval", "title!,platform!,scheduled_at:t,player_id:u", "idea,drafted,approved,published", approve=True),
  R("reputation-incidents", "Controversy reporting; Reputation incident management", "title!,severity,reported_at:t", "reported,assessing,responding,closed", restricted=True),
  R("statements", "Public statement preparation and approval", "incident_id:u,title!,body_ref", "draft,legal_review,approved,issued", restricted=True, approve=True),
  R("sponsor-obligations", "Sponsor appearances; Contractual appearance tracking", "player_id:u!,sponsor!,obligation_type,due_on:d", "scheduled,completed,missed"),
  R("brand-partnerships", "Brand partnership tracking", "player_id:u!,partner!,starts_on:d,ends_on:d", "proposed,active,ended"),
  R("asset-library", "Approved photography and video libraries", "player_id:u,asset_type!,file_ref,consent_ref", "pending_consent,approved,retired"),
  R("image-rights-consents", "Image rights and consent", "player_id:u!,scope!,expires_on:d", "active,expired,withdrawn", restricted=True),
], notes="Must respect image rights, consent, confidentiality and approved spokesperson responsibilities."),
M("player-relations-management", "rel", "Section 9 - Player Relations & Management", [
  R("meetings", "One-to-one manager meetings", "player_id:u!,meeting_type!,scheduled_at:t!", "scheduled,held,cancelled", restricted=True),
  R("feedback-sessions", "Performance feedback meetings", "player_id:u!,held_on:d,summary_ref", "scheduled,held", restricted=True),
  R("concerns-requests", "Player concerns and requests", "player_id:u!,summary!", "open,in_progress,resolved", restricted=True),
  R("grievances", "Player grievances", "player_id:u!,summary!", "received,under_review,resolved,closed", restricted=True),
  R("leadership-group", "Captain and leadership group", "player_id:u!,leadership_role!,from_on:d", "active,ended"),
  R("development-objectives", "Development objectives", "player_id:u!,objective!,review_on:d", "active,achieved,dropped"),
  R("mentoring", "Mentoring relationships", "mentor_id:u!,mentee_id:u!,starts_on:d", "active,ended"),
  R("agent-communications", "Agent communication coordination", "player_id:u!,agent_ref,summary,occurred_on:d", restricted=True),
  R("contract-discussions", "Contract discussion scheduling", "player_id:u!,scheduled_at:t", "planned,held,cancelled", restricted=True),
  R("surveys", "Player satisfaction surveys (voluntary)", "title!,opens_on:d,closes_on:d", "draft,open,closed"),
  R("survey-responses", "Voluntary squad morale feedback", "survey_id:u!,responses:j", restricted=True),
  R("recognitions", "Player recognition and rewards", "player_id:u!,title!,awarded_on:d"),
  R("exit-interviews", "Exit interviews", "player_id:u!,conducted_on:d,summary_ref", "scheduled,held", restricted=True),
], notes="Access to personal discussions and grievances must be restricted to named individuals."),
M("player-welfare-personal-support", "welf", "Section 4 - Player Welfare & Personal Support", [
  R("profiles", "Player welfare profiles (authorised support information)", "player_id:u!,support_summary", "active,closed", restricted=True),
  R("check-ins", "Regular welfare check-ins", "player_id:u!,scheduled_at:t!", "scheduled,completed,missed", restricted=True),
  R("support-requests", "Confidential support requests", "player_id:u!,request_type!", "received,assigned,in_progress,closed", restricted=True),
  R("counselling-appointments", "Counselling appointment coordination (booking only)", "player_id:u!,scheduled_at:t!,provider_ref", "scheduled,attended,cancelled", restricted=True),
  R("workload-concerns", "Flag concerns for authorised professionals", "player_id:u!,summary!", "flagged,acknowledged,closed", restricted=True),
  R("family-support", "Family-related assistance", "player_id:u!,support_type!", "requested,in_progress,done", restricted=True),
  R("relocation-assistance", "Relocation for new players", "player_id:u!,arrival_on:d", "planned,in_progress,complete"),
  R("language-support", "Language assistance", "player_id:u!,language!,provider", "active,completed"),
  R("financial-education", "Financial education sessions", "title!,session_on:d"),
  R("career-development", "Career and personal development planning", "player_id:u!,plan_ref", "active,completed"),
  R("retirement-transition", "Retirement transition support", "player_id:u!,plan_ref", "planned,active,completed", restricted=True),
  R("grievances", "Confidential player complaints", "player_id:u!,summary!", "received,under_review,resolved,closed", restricted=True),
], notes="Sensitive welfare and counselling records live in restricted specialist systems; this module coordinates access and scheduling only."),
M("squad-player-coordination", "squad", "Navigation 02 - Football (Squad & Players)", [
  R("players", "Player profiles", "full_name!,squad_number:n,position,date_of_birth:d,nationality", "active,on_loan,inactive,departed"),
  R("squads", "First team, age-group squads", "name!,season!,squad_type", "active,archived"),
  R("memberships", "Squad membership", "squad_id:u!,player_id:u!,joined_on:d", "active,ended"),
  R("availability", "Authorised availability (from Injury/Eligibility)", "player_id:u!,availability_status!,source_module!,effective_from:d", "current,superseded"),
  R("selections", "Squad selection", "fixture_id:u!,player_id:u!,selection_type", "proposed,confirmed", approve=True),
  R("onboarding-tasks", "New Player Onboarding workflow tasks", "player_id:u!,department!,title!", "open,done,blocked"),
  R("calendars", "Personal schedules", "player_id:u!,title!,starts_at:t"),
  R("emergency-contacts", "Emergency contacts", "player_id:u!,contact_name!,relationship,phone", restricted=True),
]),
M("staff-management-human-resources", "hr", "Section 21 - Staff Management & Human Resources", [
  R("staff", "Staff directory", "full_name!,job_title!,department_id:u,start_on:d", "active,on_leave,left"),
  R("contracts", "Staff contracts", "staff_id:u!,contract_type,starts_on:d,ends_on:d", "draft,active,ended", restricted=True),
  R("leave-requests", "Leave management", "staff_id:u!,starts_on:d!,ends_on:d!", "requested,approved,rejected,cancelled", approve=True),
  R("shifts", "Shift scheduling", "staff_id:u!,shift_date:d!,start_time:h,end_time:h"),
  R("training-records", "Staff training; Professional development", "staff_id:u!,course!,completed_on:d"),
  R("performance-reviews", "Performance reviews", "staff_id:u!,review_on:d,summary_ref", "scheduled,held", restricted=True),
  R("feedback", "Staff feedback", "staff_id:u,summary", restricted=True),
  R("grievances", "Staff grievances", "staff_id:u!,summary!", "received,under_review,resolved,closed", restricted=True),
  R("disciplinary-cases", "Disciplinary processes", "staff_id:u!,summary!,opened_on:d", "open,hearing,closed", restricted=True),
  R("onboarding-tasks", "Recruitment and onboarding", "staff_id:u!,title!,due_on:d", "open,done"),
  R("offboarding-tasks", "Offboarding", "staff_id:u!,title!,due_on:d", "open,done"),
  R("department-transfers", "Department transfers", "staff_id:u!,from_department_id:u,to_department_id:u!,effective_on:d", "requested,approved,rejected,completed", approve=True),
  R("documents", "Employee documentation", "staff_id:u!,doc_type!,file_ref", restricted=True),
]),
M("suspension-player-eligibility-management", "elig", "Section 2 - Suspension & Player Eligibility", [
  R("card-events", "Yellow and red card tracking", "player_id:u!,competition!,card_type!,fixture_id:u,occurred_on:d!"),
  R("threshold-rules", "Configurable, versioned accumulation rules", "competition!,rule_version!,yellow_threshold:n,ban_matches:n", "draft,active,superseded", approve=True),
  R("suspensions", "Suspension calculation, history and served", "player_id:u!,competition!,reason!,matches_banned:n!", "pending,active,served,overturned"),
  R("suspension-matches", "Suspension calendar", "suspension_id:u!,fixture_id:u!,served:b"),
  R("appeals", "Appeal management", "suspension_id:u!,deadline_on:d,filed_on:d", "open,upheld,rejected"),
  R("eligibility-checks", "Competition eligibility before a fixture", "fixture_id:u!,player_id:u!,result", "eligible,ineligible,warning"),
  R("internal-restrictions", "Club-imposed restrictions (separate from official)", "player_id:u!,restriction_type!,reason,starts_on:d,ends_on:d", "active,lifted", restricted=True, approve=True),
  R("squad-alerts", "Warn when an ineligible player is selected", "fixture_id:u!,player_id:u!,alert_type!,raised_at:t", "open,acknowledged,resolved"),
  R("reports", "Squad eligibility reports", "title!,fixture_id:u", "requested,generated"),
], notes="Competition regulations differ, so thresholds and ban lengths come from versioned rule records, not hard-coded logic."),
M("tactical-strategy-decision-management", "tact", "Navigation 02 - Football (Tactical Strategy) and 07 - Intelligence (Decision Management)", [
  R("game-plans", "Tactical game plans", "fixture_id:u,title!,formation", "draft,approved,archived", approve=True),
  R("formations", "Formation library", "name!,structure", "active,retired"),
  R("set-pieces", "Set-piece library", "name!,set_piece_type,diagram_ref"),
  R("opposition-analyses", "Opposition analysis", "fixture_id:u,opponent!,summary_ref"),
  R("player-roles", "Player roles per game plan", "game_plan_id:u!,player_id:u!,role!"),
  R("lineups", "Provisional line-ups (restricted until announced)", "game_plan_id:u!,lineup:j", "draft,confirmed", restricted=True, approve=True),
  R("video-sessions", "Video analysis sessions", "title!,scheduled_at:t,audience", "planned,held"),
  R("decisions", "Decision Management", "title!,context,decided_on:d,decision_maker_id:u", "proposed,approved,rejected,superseded", approve=True),
  R("decision-options", "Options considered", "decision_id:u!,option!,rationale"),
]),
M("team-culture-social-activities-team-bonding", "culture", "Section 6 - Team Culture, Social Activities & Team Bonding", [
  R("events", "Team dinners, outings, lunches, recovery breakfasts, end-of-season events", "title!,event_type!,starts_at:t!,venue", "planned,confirmed,completed,cancelled"),
  R("dinner-plans", "Team dinner planner", "event_id:u!,restaurant!,reservation_ref,seating:j,menu:j", "draft,booked,done"),
  R("rsvps", "Attendance and RSVPs", "event_id:u!,person_id:u!", "invited,accepted,declined,cancelled"),
  R("dietary-requirements", "Dietary and allergy requirements (restricted)", "person_id:u!,event_id:u,requirement!", restricted=True),
  R("transport", "Event transport", "event_id:u!,transport_ref,pickup_at:t"),
  R("expenses", "Event expenditure and payment arrangements", "event_id:u!,description!,amount:m!"),
  R("birthdays", "Birthday calendar", "person_name!,birthday:d!,person_id:u"),
  R("celebrations", "Welcome, farewell and milestone events", "title!,celebration_type!,occurs_on:d", "planned,done"),
  R("feedback", "Event feedback", "event_id:u!,rating:n,comments"),
  R("traditions", "Team traditions", "title!,description"),
  R("recognitions", "Recognition events", "person_id:u,title!,awarded_on:d"),
  R("social-budgets", "Social budget", "season!,amount:m!,currency"),
]),
M("travel-accommodation-relocation", "accom", "Section 16 - Travel, Accommodation & Relocation (accommodation and relocation)", [
  R("accommodations", "Hotel management; Local accommodation support", "name!,accommodation_type!,address,city", "active,inactive"),
  R("reservations", "Hotel and housing reservations", "accommodation_id:u!,trip_id:u,check_in:d!,check_out:d!", "requested,confirmed,cancelled", approve=True),
  R("room-allocations", "Room allocations", "reservation_id:u!,person_id:u!,room_label"),
  R("relocation-cases", "Relocation for incoming players and staff", "person_id:u!,person_type!,arrival_on:d", "planned,in_progress,completed"),
  R("relocation-tasks", "Relocation checklist", "case_id:u!,title!,due_on:d", "open,done"),
  R("visa-applications", "Visa and work-permit workflows", "person_id:u!,visa_type!,submitted_on:d,decision_on:d", "draft,submitted,approved,rejected", restricted=True),
  R("family-travel", "Family travel coordination", "person_id:u!,family_member_name!,trip_id:u", "requested,confirmed,cancelled", restricted=True),
  R("housing-support", "Housing search support", "case_id:u!,description", "open,done"),
], notes="Overlaps with travel-logistics-management. Boundary used here: this module owns accommodation, relocation and visas; travel-logistics owns trips, itineraries, bookings and disruptions."),
M("travel-logistics-management", "logi", "Navigation 04 - Club Operations (Travel & Logistics)", [
  R("trips", "Player and staff travel; Match postponed", "title!,trip_type!,departs_at:t!,returns_at:t,destination", "planning,confirmed,in_progress,completed,cancelled"),
  R("itineraries", "Team itineraries", "trip_id:u!,title!,items:j", "draft,published"),
  R("bookings", "Flights and transport bookings", "trip_id:u!,booking_type!,provider,reference,starts_at:t", "requested,confirmed,cancelled"),
  R("traveller-manifest", "Who is travelling", "trip_id:u!,person_id:u!,person_type", "confirmed,cancelled"),
  R("transfers", "Airport and ground transfers", "trip_id:u!,pickup_at:t,pickup_location,vehicle_ref", "requested,confirmed,done"),
  R("equipment-shipments", "Equipment transportation", "trip_id:u!,description!", "packed,in_transit,delivered"),
  R("travel-documents", "International travel documentation checks", "trip_id:u!,person_id:u!,doc_type!,expires_on:d", "pending,verified,missing", restricted=True),
  R("disruptions", "Travel disruption management", "trip_id:u!,description!,reported_at:t", "open,mitigating,resolved"),
  R("travel-safety-plans", "Travel safety procedures", "trip_id:u!,plan_ref", "draft,approved", approve=True),
], notes="Boundary with travel-accommodation-relocation: this module owns trips, bookings and disruptions; accommodation, relocation and visas live there."),
]

# ---------------------------------------------------------------- helpers
def pascal(s): return "".join(p.capitalize() for p in re.split(r"[-_]", s))
def camel(s): p = pascal(s); return p[0].lower() + p[1:]
def snake(s): return s.replace("-", "_")

def zod(t, req):
    base = {"s": "z.string().trim()", "d": "z.iso.date()", "u": "z.uuid()", "n": "z.number().int()",
            "b": "z.boolean()", "t": "z.iso.datetime({ offset: true })", "m": "z.number().nonnegative()",
            "j": "z.record(z.string(), z.unknown())", "h": 'z.string().regex(/^\\d{2}:\\d{2}$/)'}[t]
    if t == "s": base += ".min(1).max(200)" if req else ".max(2000)"
    return base if req else base + ".optional()"

SQL = {"s": "text", "d": "date", "u": "uuid", "n": "integer", "b": "boolean", "t": "timestamptz",
       "m": "numeric(14,2)", "j": "jsonb", "h": "time"}

def perm(m, r, kind): return f"{m.prefix}.{'restricted.' if r.restricted else ''}{r.route}.{kind}"

def gen_module(m, root, template):
    d = os.path.join(root, m.folder)
    impl = [f for sub in ("services", "repositories") if os.path.isdir(os.path.join(d, sub))
            for f in os.listdir(os.path.join(d, sub)) if f != ".gitkeep"]
    if impl:  # never clobber a module someone has started implementing
        print(f"SKIP {m.folder}: has implementation files in services/ or repositories/")
        return
    for sub in ("routes", "controllers", "schemas", "policies", "middleware", "errors", "database/migrations"):
        shutil.rmtree(os.path.join(d, sub), ignore_errors=True)
        os.makedirs(os.path.join(d, sub), exist_ok=True)
    w = lambda rel, txt: open(os.path.join(d, rel), "w").write(txt)

    # shared middleware + errors copied from template, key prefix rewritten
    for f in os.listdir(os.path.join(template, "middleware")):
        if f.endswith(".ts"):
            txt = open(os.path.join(template, "middleware", f)).read().replace("recruit", m.prefix)
            w(f"middleware/{f}", txt)
    shutil.copy(os.path.join(template, "errors/app-error.ts"), os.path.join(d, "errors/app-error.ts"))

    # index.ts
    w("index.ts", f"""// {m.folder} backend module, mounted at /modules/{m.folder}.
// Scaffold only: handlers return 501 until services are implemented.
import {{ Router }} from "express";
import routes from "./routes/index.ts";
import {{ errorHandler, notFound }} from "./middleware/index.ts";

const router = Router();
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export default router;
""")

    # controllers/pending.ts
    w("controllers/pending.ts", open(os.path.join(template, "controllers/pending.ts")).read())

    perms, imports, uses = [], [], []
    for r in m.res:
        key = pascal(r.route)
        perms.append(f'  {key}Read: "{perm(m, r, "read")}",')
        perms.append(f'  {key}Manage: "{perm(m, r, "manage")}",')
        if r.approve: perms.append(f'  {key}Approve: "{perm(m, r, "approve")}",')
        imports.append(f'import {camel(r.route)}Routes from "./{r.route}.routes.ts";')
        uses.append(f'router.use("/{r.route}", {camel(r.route)}Routes);')

        # controller
        ops = [("list", "GET", ""), ("create", "POST", ""), ("get", "GET", "/:id"), ("update", "PATCH", "/:id")]
        if r.approve: ops += [("approve", "POST", "/:id/approve"), ("reject", "POST", "/:id/reject")]
        w(f"controllers/{r.route}.controller.ts",
          'import { pending } from "./pending.ts";\n\nexport const controller = {\n' +
          "".join(f'  {n}: pending("{v} /{r.route}{p}"),\n' for n, v, p in ops) + "};\n")

        # schema
        fields = "".join(f"  {camel(n)}: {zod(t, q)},\n" for n, t, q in r.fields)
        status = (f'  status: z.enum([{", ".join(chr(34)+s+chr(34) for s in r.statuses)}]).optional(),\n'
                  if r.statuses else "")
        w(f"schemas/{r.route}.schemas.ts", f"""import {{ z }} from "zod";

export const createSchema = z.strictObject({{
{fields}}});
export const updateSchema = createSchema.partial();
export const listQuerySchema = z.object({{
{status}  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
}});
export const idParamsSchema = z.object({{ id: z.uuid() }});
""")

        # routes
        P, rt = key, r.route
        L = [f'  router.{{v}}("{{p}}", requirePermission(Permission.{P}{{k}}), {{rest}}controller.{{c}});']
        def line(verb, path, k, mids, c, audit):
            return (f'router.{verb}("{path}", requirePermission(Permission.{P}{k}), {mids}'
                    f'{audit}, controller.{c});')
        aa = lambda a: f'auditAccess({{ action: "{rt}.{a}", resourceType: "{rt}" }})'
        am = lambda a: f'auditMutation({{ action: "{rt}.{a}", resourceType: "{rt}" }})'
        lines = [
          line("get", "/", "Read", "validateQuery(listQuerySchema), ", "list", aa("list")),
          line("post", "/", "Manage", "idempotency(), validateBody(createSchema), ", "create", am("create")),
          line("get", "/:id", "Read", "validateParams(idParamsSchema), ", "get", aa("get")),
          line("patch", "/:id", "Manage", "validateParams(idParamsSchema), validateBody(updateSchema), ", "update", am("update")),
        ]
        if r.approve:
            lines += [line("post", "/:id/approve", "Approve", "validateParams(idParamsSchema), ", "approve", am("approve")),
                      line("post", "/:id/reject", "Approve", "validateParams(idParamsSchema), ", "reject", am("reject"))]
        w(f"routes/{rt}.routes.ts", f"""import {{ Router }} from "express";
import {{ Permission }} from "../policies/permissions.ts";
import {{
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
}} from "../middleware/index.ts";
import {{ createSchema, idParamsSchema, listQuerySchema, updateSchema }} from "../schemas/{rt}.schemas.ts";
import {{ controller }} from "../controllers/{rt}.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

{chr(10).join(lines)}

export default router;
""")

    w("routes/index.ts", 'import { Router } from "express";\n' + "\n".join(imports) +
      "\n\nconst router = Router();\n" + "\n".join(uses) + "\n\nexport default router;\n")
    w("policies/permissions.ts", "export const Permission = {\n" + "\n".join(perms) + "\n} as const;\n")

    # migrations
    mig_ids = []
    def mig(i, name, up, down):
        mid = f"{i:03d}_create_{m.prefix}_{name}"
        mig_ids.append(mid)
        w(f"database/migrations/{mid}.ts",
          f'export const migration = {{\n  id: "{mid}",\n  name: "Create {m.prefix}_{name}",\n  up: [\n' +
          ",\n".join(f"    `{u}`" for u in up) + f'\n  ],\n  down: ["DROP TABLE IF EXISTS {m.prefix}_{name}"],\n}} as const;\n')
    for i, r in enumerate(m.res, 1):
        tbl = f"{m.prefix}_{snake(r.route)}"
        cols = ["id uuid PRIMARY KEY DEFAULT gen_random_uuid()", "club_id uuid NOT NULL"]
        for n, t, q in r.fields:
            cols.append(f"{n} {SQL[t]}{' NOT NULL' if q else ''}")
        if r.statuses:
            enum = ", ".join(f"'{s}'" for s in r.statuses)
            cols.append(f"status text NOT NULL DEFAULT '{r.statuses[0]}' CHECK (status IN ({enum}))")
        cols += ["created_at timestamptz NOT NULL DEFAULT now()", "updated_at timestamptz NOT NULL DEFAULT now()"]
        idx = f"CREATE INDEX {tbl}_club_idx ON {tbl} (club_id{', status' if r.statuses else ''})"
        mig(i, snake(r.route), ["CREATE TABLE %s (\n      %s\n    )" % (tbl, ",\n      ".join(cols)), idx], None)
    n = len(m.res)
    mig(n + 1, "audit_logs", [f"CREATE TABLE {m.prefix}_audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, actor_id uuid, action text NOT NULL, resource_type text NOT NULL, resource_id text, metadata jsonb, created_at timestamptz NOT NULL DEFAULT now())"], None)
    mig(n + 2, "event_outbox", [f"CREATE TABLE {m.prefix}_event_outbox (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), club_id uuid NOT NULL, event_type text NOT NULL, payload jsonb NOT NULL, published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())"], None)
    w("database/migrations/index.ts",
      "".join(f'import {{ migration as m{i} }} from "./{mid}.ts";\n' for i, mid in enumerate(mig_ids)) +
      "\nexport const migrations = [" + ", ".join(f"m{i}" for i in range(len(mig_ids))) + "];\n")

    # docs
    rows = "\n".join(f"| {r.guide} | `/{r.route}` | `{m.prefix}_{snake(r.route)}` | {'restricted' if r.restricted else ''}{' + approval' if r.approve else ''} |" for r in m.res)
    notes = f"\n## Notes\n\n{m.notes}\n" if m.notes else ""
    w("docs/README.md", f"""# {m.folder}

Status: scaffold (all endpoints return 501).
Guide source: {m.section}.
Permission prefix: `{m.prefix}.` (restricted resources use `{m.prefix}.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
{rows}

Also generated: `{m.prefix}_audit_logs`, `{m.prefix}_event_outbox`.
{notes}
Not built: services, repositories, jobs, events, integrations, tests.
""")

if __name__ == "__main__":
    root = sys.argv[1]
    template = os.path.join(root, "recruitment-scouting-talent-identification")
    for m in MODULES:
        gen_module(m, root, template)
    print(f"generated {len(MODULES)} modules, {sum(len(m.res) for m in MODULES)} resources")
