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
}

export interface ComparisonResult {
  targets: TargetComparison[];
  /** Per attribute: the target id(s) with the highest average (ties all listed). */
  leaders: Record<ComparisonRating, string[]>;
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

    return {
      targetId,
      reportCount: own.length,
      ratings,
      overallAverage,
      recommendations,
      conflict: conflictReasons.length > 0,
      conflictReasons,
      reports: own,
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

  return { targets, leaders };
}
