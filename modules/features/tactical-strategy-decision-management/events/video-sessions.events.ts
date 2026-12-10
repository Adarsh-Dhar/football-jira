import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const videoSessionEventNames = TACT_EVENT_NAMES.videoSessions;
export const createVideoSessionEvent =
  createDomainEventFactory(videoSessionEventNames);
