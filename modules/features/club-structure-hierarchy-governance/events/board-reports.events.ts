import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const boardReportsEventNames = GOV_EVENT_NAMES.boardReports;
export const createBoardReportsEvent =
  createDomainEventFactory(boardReportsEventNames);
