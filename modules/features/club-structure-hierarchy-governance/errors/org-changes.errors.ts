import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function orgChangesNotFound(org_changesId: string) {
  return govError({
    code: GOV_ERROR_CODES.ORG_CHANGES_NOT_FOUND,
    details: { org_changesId },
  });
}
