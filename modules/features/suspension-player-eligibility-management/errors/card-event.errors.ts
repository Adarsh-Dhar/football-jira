import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function cardEventNotFound(cardEventId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.CARD_EVENT_NOT_FOUND,
    details: { cardEventId },
  });
}
