import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function expendituresNotFound(expendituresId: string) {
  return finError({
    code: FIN_ERROR_CODES.EXPENDITURES_NOT_FOUND,
    details: { expendituresId },
  });
}
