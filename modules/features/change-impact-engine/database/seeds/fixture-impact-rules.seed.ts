import type { Seed, SeedStatement } from "./seed.types.ts";

interface FixtureRuleSeed {
  name: string;
  triggerEvent: string;
  summary: string;
}

/**
 * Operational follow-up produced for every fixture change. The
 * moduleKeys match the backend module ids so affected-module
 * records point at the departments that must react; actionPlans
 * use the ImpactEngineService format (title + dueInDays).
 */
const FIXTURE_ACTIONS = {
  createAssessment: true,
  summary: "A fixture change requires operational review.",
  severity: "high",
  affectedModules: [
    {
      moduleKey: "travel-logistics-management",
      impactDescription:
        "Travel and accommodation arrangements may no longer match the fixture.",
      requiredAction:
        "Reconfirm departure, arrival and accommodation.",
    },
    {
      moduleKey: "facilities-infrastructure-maintenance",
      impactDescription:
        "Venue access and preparation may need to be rescheduled.",
      requiredAction: "Reconfirm venue access and preparation.",
    },
    {
      moduleKey: "kit-equipment-management",
      impactDescription:
        "Equipment transport and preparation deadlines may have changed.",
      requiredAction: "Update the equipment transport plan.",
    },
    {
      moduleKey: "match-officials-competition-administration",
      impactDescription:
        "Officials and competition arrangements may need confirmation.",
      requiredAction:
        "Reconfirm match officials and competition arrangements.",
    },
    {
      moduleKey: "communication-internal-collaboration",
      impactDescription:
        "Squad and staff need the revised match information.",
      requiredAction: "Notify relevant staff and squad members.",
    },
  ],
  actionPlans: [
    { title: "Reconfirm travel and accommodation", dueInDays: 1 },
    { title: "Confirm venue access and preparation", dueInDays: 1 },
    { title: "Update kit and equipment transport", dueInDays: 1 },
    { title: "Reconfirm match officials", dueInDays: 1 },
    { title: "Notify squad and staff of revised details", dueInDays: 1 },
  ],
} as const;

/**
 * One active rule per fixture change type. The engine maps the
 * fixture module's `fixt.fixture.*` outbox events onto these
 * change types, so each matched event produces its own
 * assessment, affected-module records and action plans.
 */
const FIXTURE_RULES: readonly FixtureRuleSeed[] = [
  {
    name: "Fixture rescheduled — operational review",
    triggerEvent: "fixture.rescheduled",
    summary: "A fixture reschedule requires operational review.",
  },
  {
    name: "Fixture kickoff changed — operational review",
    triggerEvent: "fixture.kickoff_changed",
    summary: "A kickoff time change requires operational review.",
  },
  {
    name: "Fixture postponed — operational review",
    triggerEvent: "fixture.postponed",
    summary: "A fixture postponement requires operational review.",
  },
];

function statementsFor(ctx: {
  clubId?: string;
}): SeedStatement[] {
  if (!ctx.clubId) {
    return [];
  }

  const clubId = ctx.clubId;

  return FIXTURE_RULES.map((rule) => ({
    // Idempotent: re-running the seed must not duplicate the rule.
    text: `INSERT INTO impact_rules
             (club_id, name, trigger_event, condition, actions, status)
           SELECT $1, $2, $3, '{}'::jsonb, $4::jsonb, 'active'
           WHERE NOT EXISTS (
             SELECT 1 FROM impact_rules existing
             WHERE existing.club_id = $1
               AND existing.trigger_event = $3
               AND existing.name = $2
           )`,
    params: [
      clubId,
      rule.name,
      rule.triggerEvent,
      JSON.stringify({
        ...FIXTURE_ACTIONS,
        summary: rule.summary,
      }),
    ],
  }));
}

/** Fixture change impact rules (per club, dev/test seeding). */
export const seed: Seed = {
  id: "fixture-impact-rules",
  name: "Fixture impact rules",
  statements: statementsFor,
};
