import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingRecordsEventNames = HR_EVENT_NAMES.trainingRecords;
export const createTrainingRecordsEvent =
  createDomainEventFactory(trainingRecordsEventNames);
