import type { Seed, SeedStatement } from "./seed.types.ts";

interface TemplateSeed {
  name: string;
  triggerEvent: string;
  steps: { key: string; title: string; moduleKey?: string }[];
}

/**
 * Shared workflow templates owned by this module. These are
 * the cross-module workflows named in the spec (New Player
 * Onboarding and friends); they are seeded per club because
 * impact_workflow_templates.club_id is NOT NULL.
 */
const SHARED_WORKFLOW_TEMPLATES: readonly TemplateSeed[] = [
  {
    name: "New Player Onboarding",
    triggerEvent: "trial.converted_to_player",
    steps: [
      { key: "registration", title: "Complete player registration", moduleKey: "contracts-transfers-registration" },
      { key: "guardians", title: "Link guardians and collect consents", moduleKey: "academy-youth-development" },
      { key: "team-placement", title: "Assign to squad / age-group team", moduleKey: "squad-player-coordination" },
      { key: "kit", title: "Issue kit and equipment", moduleKey: "kit-equipment-management" },
      { key: "medical", title: "Schedule medical / welfare checks", moduleKey: "medical-performance-coordination" },
      { key: "profile", title: "Publish player profile and portal access", moduleKey: "player-relations-management" },
    ],
  },
  {
    name: "Player Injury Response",
    triggerEvent: "*",
    steps: [
      { key: "assess", title: "Assess injury severity and immediate care", moduleKey: "injury-management-rehabilitation" },
      { key: "notify", title: "Notify medical and player-welfare teams", moduleKey: "medical-performance-coordination" },
      { key: "coverage", title: "Arrange squad cover for affected fixtures", moduleKey: "fixture-matchweek-manager" },
      { key: "rehab", title: "Open rehabilitation plan", moduleKey: "injury-management-rehabilitation" },
      { key: "return", title: "Manage graduated return-to-play", moduleKey: "injury-management-rehabilitation" },
    ],
  },
  {
    name: "Match Postponement Response",
    triggerEvent: "fixture.postponed",
    steps: [
      { key: "reschedule", title: "Agree new fixture date", moduleKey: "fixture-matchweek-manager" },
      { key: "officials", title: "Re-confirm officials and venue", moduleKey: "match-officials-competition-administration" },
      { key: "travel", title: "Update travel and accommodation bookings", moduleKey: "travel-logistics-management" },
      { key: "notify", title: "Notify squads, staff and supporters", moduleKey: "communication-internal-collaboration" },
    ],
  },
  {
    name: "Contract Expiry Review",
    triggerEvent: "contract.expired",
    steps: [
      { key: "eligibility", title: "Check player eligibility and registration status", moduleKey: "contracts-transfers-registration" },
      { key: "squad", title: "Review squad place and pathway position", moduleKey: "squad-player-coordination" },
      { key: "renewal", title: "Initiate renewal or release workflow", moduleKey: "contracts-transfers-registration" },
      { key: "comms", title: "Inform player, guardians and agents", moduleKey: "player-relations-management" },
    ],
  },
  {
    name: "Safeguarding Case Response",
    triggerEvent: "safeguarding.case_created",
    steps: [
      { key: "assign", title: "Assign case officer and restrict access", moduleKey: "club-ethics-conduct-compliance" },
      { key: "preserve", title: "Preserve records and communications", moduleKey: "club-knowledge-standard-operating-procedures" },
      { key: "review", title: "Schedule case review and actions", moduleKey: "club-ethics-conduct-compliance" },
    ],
  },
];

function statementsFor(ctx: {
  clubId?: string;
}): SeedStatement[] {
  if (!ctx.clubId) {
    return [];
  }

  const clubId = ctx.clubId;

  return SHARED_WORKFLOW_TEMPLATES.map((template) => ({
    text: `INSERT INTO impact_workflow_templates
             (club_id, name, trigger_event, steps, status)
           VALUES ($1, $2, $3, $4::jsonb, 'active')
           ON CONFLICT DO NOTHING`,
    params: [
      clubId,
      template.name,
      template.triggerEvent,
      JSON.stringify(template.steps),
    ],
  }));
}

/** Shared workflow templates (per club, dev/test seeding). */
export const seed: Seed = {
  id: "shared-workflow-templates",
  name: "Shared workflow templates",
  statements: statementsFor,
};
