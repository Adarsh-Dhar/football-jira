import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function decisionRightsNotFound(decision_rightsId: string) {
  return govError({
    code: GOV_ERROR_CODES.DECISION_RIGHTS_NOT_FOUND,
    details: { decision_rightsId },
  });
}
