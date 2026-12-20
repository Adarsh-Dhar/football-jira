// Pure scoring helpers for position-specific scout evaluations.
// Kept framework-free so unit tests can exercise them without a
// database.

export interface TemplateAttributeLike {
  key: string;
  name: string;
  category?: string;
  weight: number;
  required: boolean;
}

export interface AttributeRatingInput {
  key: string;
  rating: number;
  comment?: string;
}

export interface WeightedEvaluation {
  /** Weighted mean of the rated attributes, 1-10, or null when none rated. */
  weightedScore: number | null;
  /** True only when every required attribute has a rating. */
  complete: boolean;
  /** Required attribute keys still missing a rating. */
  missingRequired: string[];
  /** Unknown attribute keys that are not part of the template. */
  unknownKeys: string[];
  ratings: {
    key: string;
    name: string;
    category: string;
    weight: number;
    /** null when the scout has not rated this attribute yet. */
    rating: number | null;
    comment?: string;
    required: boolean;
  }[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Merge submitted ratings with the template definition. Ratings for
 * unknown keys are reported, never silently stored. The weighted
 * score only counts attributes that exist on the template.
 */
export function evaluateAttributes(
  attributes: readonly TemplateAttributeLike[],
  ratings: readonly AttributeRatingInput[],
): WeightedEvaluation {
  const byKey = new Map(attributes.map((a) => [a.key, a]));
  const ratingByKey = new Map<string, AttributeRatingInput>();
  const unknownKeys: string[] = [];

  for (const rating of ratings) {
    if (byKey.has(rating.key)) {
      ratingByKey.set(rating.key, rating);
    } else {
      unknownKeys.push(rating.key);
    }
  }

  const merged = attributes.map((attribute) => {
    const rating = ratingByKey.get(attribute.key);
    return {
      key: attribute.key,
      name: attribute.name,
      category: attribute.category ?? "general",
      weight: attribute.weight,
      rating: rating?.rating ?? null,
      comment: rating?.comment,
      required: attribute.required,
    };
  });

  const rated = merged.filter(
    (a): a is typeof a & { rating: number } => a.rating !== null,
  );

  let weightedScore: number | null = null;
  if (rated.length > 0) {
    const weightTotal = rated.reduce((sum, a) => sum + a.weight, 0);
    const weightedTotal = rated.reduce(
      (sum, a) => sum + a.rating * a.weight,
      0,
    );
    weightedScore =
      weightTotal > 0 ? round2(weightedTotal / weightTotal) : null;
  }

  const missingRequired = attributes
    .filter((a) => a.required && !ratingByKey.has(a.key))
    .map((a) => a.key);

  return {
    weightedScore,
    complete: missingRequired.length === 0 && rated.length > 0,
    missingRequired,
    unknownKeys,
    ratings: merged,
  };
}
