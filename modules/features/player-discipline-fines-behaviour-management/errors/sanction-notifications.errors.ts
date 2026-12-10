import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function sanctionNotificationsNotFound(sanction_notificationsId: string) {
  return discError({
    code: DISC_ERROR_CODES.SANCTION_NOTIFICATIONS_NOT_FOUND,
    details: { sanction_notificationsId },
  });
}
