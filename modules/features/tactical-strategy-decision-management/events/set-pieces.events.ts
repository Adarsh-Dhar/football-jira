import { TACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const setPieceEventNames = TACT_EVENT_NAMES.setPieces;
export const createSetPieceEvent =
  createDomainEventFactory(setPieceEventNames);
