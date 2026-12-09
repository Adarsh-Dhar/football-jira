import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function developmentPlanNotFound(
  planId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DEVELOPMENT_PLAN_NOT_FOUND,
    details: { planId },
  });
}

export function invalidGoalTransition(
  from: string,
  to: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DEVELOPMENT_GOAL_TRANSITION_INVALID,
    message: `Cannot transition goal from ${from} to ${to}`,
    details: { from, to },
  });
}

export function overdueDevelopmentReview(
  planId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DEVELOPMENT_REVIEW_OVERDUE,
    details: { planId },
  });
}
