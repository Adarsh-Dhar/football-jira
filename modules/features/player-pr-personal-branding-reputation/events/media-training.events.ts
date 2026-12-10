import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const mediaTrainingEventNames = PPR_EVENT_NAMES.mediaTraining;
export const createMediaTrainingEvent =
  createDomainEventFactory(mediaTrainingEventNames);
