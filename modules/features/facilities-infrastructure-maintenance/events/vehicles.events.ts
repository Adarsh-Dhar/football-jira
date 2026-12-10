import { FAC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const vehiclesEventNames = FAC_EVENT_NAMES.vehicles;
export const createVehiclesEvent =
  createDomainEventFactory(vehiclesEventNames);
