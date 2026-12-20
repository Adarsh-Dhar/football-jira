// Pure comparison logic for shortlist player comparison. Every number
// is derived from SUBMITTED scouting reports - never from manually
// entered ratings - so the Head Scout can trace each figure back to
// the report (and scout) that produced it.

export const COMPARISON_RATINGS = [
  "firstTouch",
  "passing",
  "dribbling",
  "finishing",
  "tacticalUnderstanding",
  "physical",
  "mental",
  "positionalSuitability",
  "potential",
] as const;
export type ComparisonRating = (typeof COMPARISON_RATINGS)[number];

/** Rating spread (max - min across scouts) at or above this is a disagreement. */
export const RATING_CONFLICT_SPREAD = 3;

export interface ComparisonAttributeRating {
  key: string;
  name?: string;
  category?: string;
  weight?: number;
  rating: number;
  comment?: string | null;
}

export interface ComparisonReportInput {
  id: string;
  targetId: string;
  authorId: string | null;
  authorName: string | null;
  assignmentId: string | null;
  recommendation: string | null;
  confidence: string | null;
  strengths: string | null;
  weaknesses: string | null;
  summary: string | null;
  submittedAt: string | null;
  ratings: Partial<Record<ComparisonRating, number | null>>;
  // Position-specific evaluation snapshot (SCOUT DESK v27).
  templateId?: string | null;
  templateVersion?: number | null;
  templatePositionKey?: string | null;
  weightedScore?: number | null;
  attributeRatings?: ComparisonAttributeRating[];
}

export interface RatingSummary {
  average: number | null;
  min: number | null;
  max: number | null;
  /** How many submitted reports rated this attribute. */
  count: number;
  /** max - min, or null with fewer than two ratings. */
  spread: number | null;
}

export interface AttributeComparison {
  key: string;
  name: string | null;
  category: string | null;
  average: number | null;
  min: number | null;
  max: number | null;
  count: number;
  spread: number | null;
  /** Per-report ratings for scout attribution. */
  ratings: {
    reportId: string;
    authorName: string | null;
    rating: number;
    comment: string | null;
  }[];
}

export interface TargetComparison {
  targetId: string;
  reportCount: number;
  ratings: Record<ComparisonRating, RatingSummary>;
  /** Mean of the attribute averages that exist; null with no ratings. */
  overallAverage: number | null;
  recommendations: { recommend: number; monitor: number; do_not_recommend: number };
  /** True when scouts disagree: a recommend AND a do_not_recommend, or a wide rating spread. */
  conflict: boolean;
  conflictReasons: string[];
  reports: ComparisonReportInput[];
  // ---- position-specific template evaluation (v27) ----
  /** Dominant template signature used for attribute comparison. */
  template: {
    id: string | null;
    version: number | null;
    positionKey: string | null;
  } | null;
  /** Set when the player's reports span different templates/versions. */
  templateWarning: string | null;
  /** Weighted-score summary across comparable reports only. */
  weightedScore: RatingSummary | null;
  /** Matching template attributes compared across scouts. */
  attributes: Record<string, AttributeComparison>;
}

export interface ComparisonResult {
  targets: TargetComparison[];
  /** Per attribute: the target id(s) with the highest average (ties all listed). */
  leaders: Record<ComparisonRating, string[]>;
  /** True when compared players use different positional templates. */
  mixedTemplates: boolean;
  templateWarnings: string[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function summarise(values: number[]): RatingSummary {
  if (values.length === 0) {
    return { average: null, min: null, max: null, count: 0, spread: null };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    average: round1(sum / values.length),
    min,
    max,
    count: values.length,
    spread: values.length > 1 ? max - min : null,
  };
}

interface TemplateSignature {
  id: string | null;
  version: number | null;
  positionKey: string | null;
}

function signatureOf(report: ComparisonReportInput): string {
  return [
    report.templateId ?? "",
    report.templateVersion ?? "",
    report.templatePositionKey ?? "",
  ].join("|");
}

function signatureParts(signature: string): TemplateSignature {
  const [id, version, positionKey] = signature.split("|");
  return {
    id: id || null,
    version: version ? Number(version) : null,
    positionKey: positionKey || null,
  };
}

/**
 * Pick the template signature covering the most reports; ties break
 * toward the most recently submitted report's signature.
 */
function dominantSignature(
  reports: readonly ComparisonReportInput[],
): { signature: string; count: number; distinct: number } {
  const counts = new Map<string, number>();
  for (const r of reports) {
    const sig = signatureOf(r);
    counts.set(sig, (counts.get(sig) ?? 0) + 1);
  }
  let best = "";
  let bestCount = 0;
  for (const [sig, count] of counts) {
    if (count > bestCount) {
      best = sig;
      bestCount = count;
    }
  }
  return { signature: best, count: bestCount, distinct: counts.size };
}

export function buildComparison(
  targetIds: readonly string[],
  reports: readonly ComparisonReportInput[],
): ComparisonResult {
  const targets: TargetComparison[] = targetIds.map((targetId) => {
    const own = reports.filter((r) => r.targetId === targetId);

    const ratings = {} as Record<ComparisonRating, RatingSummary>;
    for (const key of COMPARISON_RATINGS) {
      const values = own
        .map((r) => r.ratings[key])
        .filter((v): v is number => typeof v === "number");
      ratings[key] = summarise(values);
    }

    const averages = COMPARISON_RATINGS.map((k) => ratings[k].average).filter(
      (v): v is number => v !== null,
    );
    const overallAverage =
      averages.length > 0
        ? round1(averages.reduce((a, b) => a + b, 0) / averages.length)
        : null;

    const recommendations = { recommend: 0, monitor: 0, do_not_recommend: 0 };
    for (const r of own) {
      if (r.recommendation === "recommend") recommendations.recommend += 1;
      else if (r.recommendation === "monitor") recommendations.monitor += 1;
      else if (r.recommendation === "do_not_recommend") {
        recommendations.do_not_recommend += 1;
      }
    }

    const conflictReasons: string[] = [];
    if (recommendations.recommend > 0 && recommendations.do_not_recommend > 0) {
      conflictReasons.push("Scouts disagree: recommend vs do not recommend");
    }
    const wide = COMPARISON_RATINGS.filter(
      (k) => (ratings[k].spread ?? 0) >= RATING_CONFLICT_SPREAD,
    );
    if (wide.length > 0) {
      conflictReasons.push(`Wide rating spread: ${wide.join(", ")}`);
    }

    // ---- template-aware attribute comparison ----
    const dominant = dominantSignature(own);
    const comparable = own.filter(
      (r) => signatureOf(r) === dominant.signature,
    );
    const templateParts = signatureParts(dominant.signature);
    const hasTemplate = own.some((r) => r.templateId);

    let templateWarning: string | null = null;
    if (dominant.distinct > 1) {
      templateWarning =
        "This player's reports use different evaluation templates or versions; " +
        "attribute comparison uses the dominant template only.";
    }

    // Union of attribute keys rated on the dominant template.
    const attributeMap = new Map<string, AttributeComparison & { _values: number[] }>();
    for (const report of comparable) {
      for (const rating of report.attributeRatings ?? []) {
        if (typeof rating.rating !== "number") continue;
        let entry = attributeMap.get(rating.key);
        if (!entry) {
          entry = {
            key: rating.key,
            name: rating.name ?? null,
            category: rating.category ?? null,
            average: null,
            min: null,
            max: null,
            count: 0,
            spread: null,
            ratings: [],
            _values: [],
          };
          attributeMap.set(rating.key, entry);
        }
        entry.name = entry.name ?? rating.name ?? null;
        entry.category = entry.category ?? rating.category ?? null;
        entry._values.push(rating.rating);
        entry.ratings.push({
          reportId: report.id,
          authorName: report.authorName,
          rating: rating.rating,
          comment: rating.comment ?? null,
        });
      }
    }
    const attributes: Record<string, AttributeComparison> = {};
    for (const [key, entry] of attributeMap) {
      const summary = summarise(entry._values);
      attributes[key] = {
        key: entry.key,
        name: entry.name,
        category: entry.category,
        average: summary.average,
        min: summary.min,
        max: summary.max,
        count: summary.count,
        spread: summary.spread,
        ratings: entry.ratings,
      };
    }

    // Weighted scores compare only across reports sharing the same
    // template id AND version - different versions are not comparable.
    let weightedScore: RatingSummary | null = null;
    if (hasTemplate && dominant.distinct === 1) {
      const values = comparable
        .map((r) => r.weightedScore)
        .filter((v): v is number => typeof v === "number");
      weightedScore = summarise(values);
    }

    return {
      targetId,
      reportCount: own.length,
      ratings,
      overallAverage,
      recommendations,
      conflict: conflictReasons.length > 0,
      conflictReasons,
      reports: own,
      template: hasTemplate ? templateParts : null,
      templateWarning,
      weightedScore,
      attributes,
    };
  });

  const leaders = {} as Record<ComparisonRating, string[]>;
  for (const key of COMPARISON_RATINGS) {
    let best: number | null = null;
    let ids: string[] = [];
    for (const t of targets) {
      const avg = t.ratings[key].average;
      if (avg === null) continue;
      if (best === null || avg > best) {
        best = avg;
        ids = [t.targetId];
      } else if (avg === best) {
        ids.push(t.targetId);
      }
    }
    leaders[key] = ids;
  }

  // Cross-player template check: weighted scores and attribute keys
  // are only meaningful when players share a positional template.
  const positionKeys = new Set(
    targets
      .map((t) => t.template?.positionKey)
      .filter((k): k is string => Boolean(k)),
  );
  const templateWarnings = targets
    .filter((t) => t.templateWarning)
    .map(
      (t) =>
        `Player ${t.targetId}: ${t.templateWarning}`,
    );
  if (positionKeys.size > 1) {
    templateWarnings.push(
      "Compared players use different positional templates; weighted scores and attribute ratings are not directly comparable.",
    );
  }

  return {
    targets,
    leaders,
    mixedTemplates: positionKeys.size > 1,
    templateWarnings,
  };
}
