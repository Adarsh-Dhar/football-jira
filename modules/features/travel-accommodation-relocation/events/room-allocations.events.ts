import { ACCOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const roomAllocationsEventNames = ACCOM_EVENT_NAMES.roomAllocations;
export const createRoomAllocationsEvent =
  createDomainEventFactory(roomAllocationsEventNames);
