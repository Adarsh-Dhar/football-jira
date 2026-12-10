import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const sanctionNotificationsEventNames = DISC_EVENT_NAMES.sanctionNotifications;
export const createSanctionNotificationsEvent =
  createDomainEventFactory(sanctionNotificationsEventNames);
