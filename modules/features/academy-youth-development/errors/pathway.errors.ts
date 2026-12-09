import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function invalidPathwayTransition(
  from: string,
  to: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.PATHWAY_TRANSITION_INVALID,
    message: `Cannot transition pathway from ${from} to ${to}`,
    details: { from, to },
  });
}

export function pathwayApprovalMissing(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.PATHWAY_APPROVAL_MISSING,
    details,
  });
}

export function invalidPathwayStage(stage: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.PATHWAY_STAGE_INVALID,
    message: `Invalid pathway stage: ${stage}`,
    details: { stage },
  });
}
