import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function fineFundLedgerNotFound(fine_fund_ledgerId: string) {
  return finError({
    code: FIN_ERROR_CODES.FINE_FUND_LEDGER_NOT_FOUND,
    details: { fine_fund_ledgerId },
  });
}
