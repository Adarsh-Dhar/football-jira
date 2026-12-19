import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function actionPlanNotFound(actionPlanId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.ACTION_PLAN_NOT_FOUND,
    details: { actionPlanId },
  });
}

export function actionPlanInvalidStatus(
  from: string,
  to: string,
) {
  return impactError({
    code: IMPACT_ERROR_CODES.ACTION_PLAN_INVALID_STATUS,
    message: `Cannot transition action plan from ${from} to ${to}`,
    details: { from, to },
  });
}

export function actionPlanJiraKeyConflict(input: {
  actionPlanId: string;
  existingKey: string;
  requestedKey: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.ACTION_PLAN_JIRA_KEY_CONFLICT,
    details: input,
  });
}

export function actionPlanApprovalInProgress(input: {
  actionPlanId: string;
  actorId?: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.ACTION_PLAN_APPROVAL_IN_PROGRESS,
    details: input,
  });
}

export function actionPlanApprovalTokenMismatch(input: {
  actionPlanId: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.ACTION_PLAN_APPROVAL_TOKEN_MISMATCH,
    details: input,
  });
}

export function actionPlanAssessmentMismatch(input: {
  actionPlanId: string;
  assessmentId: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.ACTION_PLAN_ASSESSMENT_MISMATCH,
    details: input,
  });
}
