import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const campaignsEventNames = MKTG_EVENT_NAMES.campaigns;
export const createCampaignsEvent =
  createDomainEventFactory(campaignsEventNames);
