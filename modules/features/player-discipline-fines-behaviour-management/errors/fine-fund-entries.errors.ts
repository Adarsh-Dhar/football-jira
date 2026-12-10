import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function fineFundEntriesNotFound(fine_fund_entriesId: string) {
  return discError({
    code: DISC_ERROR_CODES.FINE_FUND_ENTRIES_NOT_FOUND,
    details: { fine_fund_entriesId },
  });
}
