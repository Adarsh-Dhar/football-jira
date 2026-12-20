// Built-in positional evaluation templates (SCOUT DESK v27).
//
// These are the club's starting templates, seeded per club on first
// access by EvaluationTemplatesService. They are data, not schema:
// clubs can edit attributes, weights and required flags afterwards
// and every report keeps the snapshot of the version it used.
//
// All ratings use the 1-10 scale.

export interface DefaultAttribute {
  key: string;
  name: string;
  category: string;
  description?: string;
  weight: number;
  required: boolean;
}

export interface DefaultTemplate {
  positionKey: string;
  name: string;
  description: string;
  attributes: DefaultAttribute[];
}

const TECHNICAL = "technical";
const TACTICAL = "tactical";
const PHYSICAL = "physical";
const MENTAL = "mental";

function attr(
  key: string,
  name: string,
  category: string,
  weight: number,
  required = true,
  description?: string,
): DefaultAttribute {
  return { key, name, category, weight, required, description };
}

export const DEFAULT_EVALUATION_TEMPLATES: readonly DefaultTemplate[] = [
  {
    positionKey: "goalkeeper",
    name: "Goalkeeper evaluation",
    description: "Goalkeeping-specific assessment criteria.",
    attributes: [
      attr("shot_stopping", "Shot stopping", TECHNICAL, 1.5),
      attr("reflexes", "Reflexes", PHYSICAL, 1.2),
      attr("positioning", "Positioning", TACTICAL, 1.2),
      attr("distribution", "Distribution", TECHNICAL, 1.0),
      attr("aerial_ability", "Aerial ability", PHYSICAL, 0.8),
      attr("one_on_ones", "One-on-ones", TECHNICAL, 1.0),
      attr("communication", "Communication", MENTAL, 0.8),
      attr("handling", "Handling", TECHNICAL, 0.8, false),
      attr("kicking", "Kicking", TECHNICAL, 0.6, false),
    ],
  },
  {
    positionKey: "centre_back",
    name: "Centre-back evaluation",
    description: "Central defensive assessment criteria.",
    attributes: [
      attr("defensive_positioning", "Defensive positioning", TACTICAL, 1.5),
      attr("tackling", "Tackling", TECHNICAL, 1.2),
      attr("aerial_ability", "Aerial ability", PHYSICAL, 1.0),
      attr("anticipation", "Anticipation", TACTICAL, 1.2),
      attr("recovery_speed", "Recovery speed", PHYSICAL, 1.0),
      attr("passing", "Passing", TECHNICAL, 0.8),
      attr("composure", "Composure", MENTAL, 0.8),
      attr("heading", "Heading", TECHNICAL, 0.8, false),
      attr("aggression", "Aggression", MENTAL, 0.6, false),
    ],
  },
  {
    positionKey: "full_back",
    name: "Full-back / wing-back evaluation",
    description: "Wide defensive assessment criteria.",
    attributes: [
      attr("defensive_positioning", "Defensive positioning", TACTICAL, 1.2),
      attr("recovery_pace", "Recovery pace", PHYSICAL, 1.2),
      attr("crossing", "Crossing", TECHNICAL, 1.0),
      attr("overlapping_runs", "Overlapping runs", TACTICAL, 0.8),
      attr("one_on_ones", "One-on-ones", TECHNICAL, 1.0),
      attr("stamina", "Stamina", PHYSICAL, 0.8),
      attr("decision_making", "Decision-making", MENTAL, 1.0),
      attr("tackling", "Tackling", TECHNICAL, 0.8, false),
    ],
  },
  {
    positionKey: "defensive_midfielder",
    name: "Defensive midfielder evaluation",
    description: "Holding midfield assessment criteria.",
    attributes: [
      attr("interceptions", "Interceptions", TECHNICAL, 1.2),
      attr("tackling", "Tackling", TECHNICAL, 1.0),
      attr("positioning", "Positioning", TACTICAL, 1.2),
      attr("ball_retention", "Ball retention", TECHNICAL, 1.0),
      attr("progressive_passing", "Progressive passing", TECHNICAL, 0.8),
      attr("defensive_awareness", "Defensive awareness", TACTICAL, 1.2),
      attr("decision_making", "Decision-making", MENTAL, 0.8),
      attr("stamina", "Stamina", PHYSICAL, 0.6, false),
    ],
  },
  {
    positionKey: "central_midfielder",
    name: "Central midfielder evaluation",
    description: "Central midfield assessment criteria.",
    attributes: [
      attr("passing", "Passing", TECHNICAL, 1.5),
      attr("vision", "Vision", TACTICAL, 1.2),
      attr("ball_control", "Ball control", TECHNICAL, 1.0),
      attr("progression", "Progression", TACTICAL, 1.0),
      attr("positioning", "Positioning", TACTICAL, 0.8),
      attr("work_rate", "Work rate", PHYSICAL, 0.8),
      attr("decision_making", "Decision-making", MENTAL, 1.0),
      attr("tackling", "Tackling", TECHNICAL, 0.6, false),
    ],
  },
  {
    positionKey: "attacking_midfielder",
    name: "Attacking midfielder evaluation",
    description: "Advanced playmaking assessment criteria.",
    attributes: [
      attr("creativity", "Creativity", TECHNICAL, 1.5),
      attr("vision", "Vision", TACTICAL, 1.2),
      attr("chance_creation", "Chance creation", TACTICAL, 1.2),
      attr("dribbling", "Dribbling", TECHNICAL, 1.0),
      attr("final_third_passing", "Final-third passing", TECHNICAL, 1.0),
      attr("shooting", "Shooting", TECHNICAL, 0.8),
      attr("movement", "Movement", TACTICAL, 0.8),
      attr("press_resistance", "Press resistance", TECHNICAL, 0.6, false),
    ],
  },
  {
    positionKey: "winger",
    name: "Winger evaluation",
    description: "Wide attacking assessment criteria.",
    attributes: [
      attr("acceleration", "Acceleration", PHYSICAL, 1.2),
      attr("dribbling", "Dribbling", TECHNICAL, 1.5),
      attr("one_on_one_ability", "One-on-one ability", TECHNICAL, 1.2),
      attr("crossing", "Crossing", TECHNICAL, 0.8),
      attr("finishing", "Finishing", TECHNICAL, 1.0),
      attr("off_ball_movement", "Off-ball movement", TACTICAL, 0.8),
      attr("creativity", "Creativity", TECHNICAL, 0.8),
      attr("stamina", "Stamina", PHYSICAL, 0.6, false),
    ],
  },
  {
    positionKey: "striker",
    name: "Striker evaluation",
    description: "Centre-forward assessment criteria.",
    attributes: [
      attr("finishing", "Finishing", TECHNICAL, 1.5),
      attr("movement", "Movement", TACTICAL, 1.2),
      attr("positioning", "Positioning", TACTICAL, 1.0),
      attr("first_touch", "First touch", TECHNICAL, 1.0),
      attr("aerial_ability", "Aerial ability", PHYSICAL, 0.8),
      attr("link_up_play", "Link-up play", TECHNICAL, 0.8),
      attr("pressing", "Pressing", TACTICAL, 0.8),
      attr("composure", "Composure", MENTAL, 0.6, false),
    ],
  },
];

/** Fallback used for targets whose position does not map cleanly. */
export const GENERIC_TEMPLATE: DefaultTemplate = {
  positionKey: "generic",
  name: "General player evaluation",
  description: "Position-agnostic assessment criteria.",
  attributes: [
    attr("first_touch", "First touch", TECHNICAL, 1.0),
    attr("passing", "Passing", TECHNICAL, 1.0),
    attr("dribbling", "Dribbling", TECHNICAL, 1.0),
    attr("finishing", "Finishing", TECHNICAL, 1.0),
    attr("tactical_understanding", "Tactical understanding", TACTICAL, 1.0),
    attr("physical", "Physical", PHYSICAL, 1.0),
    attr("mental", "Mental", MENTAL, 1.0),
    attr("positional_suitability", "Positional suitability", TACTICAL, 1.0),
    attr("potential", "Potential", MENTAL, 1.0),
  ],
};

const ALL_DEFAULTS: readonly DefaultTemplate[] = [
  ...DEFAULT_EVALUATION_TEMPLATES,
  GENERIC_TEMPLATE,
];

/**
 * Map a free-text player position ("CB", "right winger", "No. 10")
 * onto a template position_key. Order matters: more specific
 * patterns run before broad ones. Anything unrecognised falls back
 * to the generic template.
 */
const POSITION_KEY_PATTERNS: ReadonlyArray<
  readonly [string, RegExp]
> = [
  ["goalkeeper", /goal|gk|keeper/i],
  [
    "centre_back",
    /centre.?back|center.?back|\bcb\b|central defender|stopping/i,
  ],
  [
    "full_back",
    /full.?back|wing.?back|\brb\b|\blb\b|\brwb\b|\blwb\b/i,
  ],
  [
    "defensive_midfielder",
    /defensive mid|holding mid|\bcdm\b|\bdm\b|anchor/i,
  ],
  [
    "attacking_midfielder",
    /attacking mid|\bcam\b|playmaker|number 10|\bno\.? ?10\b|\b10\b/i,
  ],
  [
    "central_midfielder",
    /central mid|centre mid|center mid|\bcm\b|midfield/i,
  ],
  ["winger", /wing|\brw\b|\blw\b|\bwg\b|wide/i],
  [
    "striker",
    /striker|forward|\bst\b|\bcf\b|poacher|target man/i,
  ],
];

export function templatePositionKey(
  position: string | null | undefined,
): string {
  const value = position?.trim();
  if (!value) return GENERIC_TEMPLATE.positionKey;
  for (const [key, pattern] of POSITION_KEY_PATTERNS) {
    if (pattern.test(value)) return key;
  }
  return GENERIC_TEMPLATE.positionKey;
}

export function defaultTemplateFor(
  positionKey: string,
): DefaultTemplate {
  return (
    ALL_DEFAULTS.find((t) => t.positionKey === positionKey) ??
    GENERIC_TEMPLATE
  );
}

export function allDefaultTemplates(): readonly DefaultTemplate[] {
  return ALL_DEFAULTS;
}
