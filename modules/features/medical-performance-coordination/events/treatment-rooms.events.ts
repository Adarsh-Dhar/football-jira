import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const treatmentRoomsEventNames = MEDP_EVENT_NAMES.treatmentRooms;
export const createTreatmentRoomEvent =
  createDomainEventFactory(treatmentRoomsEventNames);
