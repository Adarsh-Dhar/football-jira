import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const notificationEventNames = ACADEMY_EVENT_NAMES.notifications;
export const createNotificationEvent =
  createDomainEventFactory(notificationEventNames);
