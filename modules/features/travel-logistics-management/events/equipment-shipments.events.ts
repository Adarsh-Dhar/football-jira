import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const equipmentShipmentsEventNames = LOGI_EVENT_NAMES.equipmentShipments;
export const createEquipmentShipmentsEvent =
  createDomainEventFactory(equipmentShipmentsEventNames);
